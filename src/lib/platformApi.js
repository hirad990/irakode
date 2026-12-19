import { account, functions, APPWRITE_CONFIG, tablesDB, Query } from "./appwrite";

const FUNCTION_ID = APPWRITE_CONFIG.apiFunctionId;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function createExecution(path, options = {}, jwt, asyncExecution = false) {
  return functions.createExecution({
    functionId: FUNCTION_ID,
    body: options.body === undefined ? "{}" : JSON.stringify(options.body),
    async: asyncExecution,
    // Appwrite Web SDK v30 names the execution request path "xpath".
    xpath: path,
    method: options.method || "GET",
    // x-appwrite-* is reserved and cannot be sent as a custom header.
    // The PHP API accepts a standard Bearer token through Authorization.
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + jwt
    }
  });
}

async function request(path, options = {}) {
  let jwt;
  try {
    jwt = (await account.createJWT()).jwt;
  } catch {
    throw new Error("نشست حساب منقضی شده است؛ دوباره وارد IRAKODE شو.");
  }

  let execution;
  try {
    execution = await createExecution(path, options, jwt, false);
  } catch (cause) {
    const error = new Error(
      cause?.message || "ارتباط با Function بک‌اند IRAKODE در Appwrite برقرار نشد."
    );
    error.code = cause?.type || "APPWRITE_FUNCTION_REQUEST_FAILED";
    error.status = cause?.code;
    throw error;
  }

  return readExecutionResponse(execution);
}

function readExecutionResponse(execution) {
  const status = Number(execution?.responseStatusCode || 0);
  let payload = {};
  try {
    payload = execution?.responseBody ? JSON.parse(execution.responseBody) : {};
  } catch {
    payload = { message: String(execution?.responseBody || "") };
  }

  if (status < 200 || status >= 300) {
    const error = new Error(payload.message || "درخواست به سرور IRAKODE انجام نشد.");
    error.status = status || 500;
    error.code = payload.error || "API_ERROR";
    throw error;
  }
  return payload;
}

async function judgeSubmission(challengeId, language, code) {
  let jwt;
  let user;
  try {
    [jwt, user] = await Promise.all([
      account.createJWT().then((result) => result.jwt),
      account.get()
    ]);
  } catch {
    throw new Error("نشست حساب منقضی شده است؛ دوباره وارد IRAKODE شو.");
  }

  let execution;
  try {
    execution = await createExecution("/api/judge/submit", {
      method: "POST",
      body: { challengeId, language, code }
    }, jwt, true);
  } catch (cause) {
    const error = new Error(cause?.message || "ارسال پاسخ برای داوری انجام نشد.");
    error.code = cause?.type || "JUDGE_START_FAILED";
    throw error;
  }

  const executionId = execution?.$id;
  if (!executionId) throw new Error("شناسهٔ اجرای داوری از Appwrite دریافت نشد.");

  const deadline = Date.now() + 180000;
  let current = execution;
  while (!["completed", "failed", "canceled"].includes(String(current?.status || ""))) {
    if (Date.now() >= deadline) {
      throw new Error("داوری بیش از حد طول کشید؛ وضعیت اجرا در Appwrite قابل بررسی است.");
    }
    await wait(800);
    current = await functions.getExecution({
      functionId: FUNCTION_ID,
      executionId
    });
  }

  if (current.status !== "completed") {
    throw new Error(current.errors || "اجرای داوری در Appwrite با خطا پایان یافت.");
  }

  // Async Function executions do not retain their response body. The PHP
  // Function stores the completed verdict in the user's private submissions.
  const stored = await tablesDB.listRows({
    databaseId: APPWRITE_CONFIG.databaseId,
    tableId: "submissions",
    queries: [
      Query.equal("userId", user.$id),
      Query.equal("challengeId", challengeId),
      Query.orderDesc("$createdAt"),
      Query.limit(20)
    ]
  });
  const row = (stored.rows || []).find((item) => item.code === code);
  if (!row) {
    throw new Error("اجرای داوری تمام شد، اما نتیجهٔ متناظر در سوابق ارسال پیدا نشد.");
  }

  let details = {};
  try { details = JSON.parse(row.notes || "{}"); } catch {}
  if (!details.verdict) {
    throw new Error("نتیجهٔ داوری در قالب مورد انتظار ذخیره نشده است.");
  }
  return { result: details };
}

const repoPath = (owner, repo) =>
  "/api/git/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);

export const platformApi = Object.freeze({
  baseUrl: APPWRITE_CONFIG.endpoint + "/functions/" + FUNCTION_ID + "/executions",
  listRepositories: () => request("/api/git/repos"),
  exploreRepositories: (query = "") => request("/api/git/explore?q=" + encodeURIComponent(query)),
  starRepository: (owner, repo) => request(repoPath(owner, repo) + "/star", { method: "PUT" }),
  unstarRepository: (owner, repo) => request(repoPath(owner, repo) + "/star", { method: "DELETE" }),
  createRepository: (data) => request("/api/git/repos", { method: "POST", body: data }),
  getRepository: (owner, repo) => request(repoPath(owner, repo)),
  getBranches: (owner, repo) => request(repoPath(owner, repo) + "/branches"),
  getContents: (owner, repo, path = "", ref = "") => {
    const query = new URLSearchParams();
    if (path) query.set("path", path);
    if (ref) query.set("ref", ref);
    return request(repoPath(owner, repo) + "/contents" + (query.size ? "?" + query.toString() : ""));
  },
  getCommits: (owner, repo, branch = "") => {
    const query = new URLSearchParams();
    if (branch) query.set("sha", branch);
    return request(repoPath(owner, repo) + "/commits" + (query.size ? "?" + query.toString() : ""));
  },
  getIssues: (owner, repo, state = "open") =>
    request(repoPath(owner, repo) + "/issues?state=" + encodeURIComponent(state)),
  createIssue: (owner, repo, data) =>
    request(repoPath(owner, repo) + "/issues", { method: "POST", body: data }),
  getPulls: (owner, repo) => request(repoPath(owner, repo) + "/pulls"),
  createPullRequest: (owner, repo, data) =>
    request(repoPath(owner, repo) + "/pulls", { method: "POST", body: data }),
  saveRepositoryFile: (owner, repo, data) =>
    request(repoPath(owner, repo) + "/files", { method: "POST", body: data }),
  createBranch: (owner, repo, data) =>
    request(repoPath(owner, repo) + "/branches", { method: "POST", body: data }),
  getReleases: (owner, repo) => request(repoPath(owner, repo) + "/releases"),
  getGitCredentials: () => request("/api/git/credentials"),
  savePrivateTestCases: (challengeId, testCases) =>
    request("/api/challenges/" + encodeURIComponent(challengeId) + "/tests", {
      method: "POST", body: { testCases }
    }),
  submitForJudging: judgeSubmission
});
