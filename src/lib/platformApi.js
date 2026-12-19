import { account, functions, APPWRITE_CONFIG } from "./appwrite";

const FUNCTION_ID = APPWRITE_CONFIG.apiFunctionId;

async function request(path, options = {}) {
  let jwt;
  try {
    const session = await account.createJWT();
    jwt = session.jwt;
  } catch {
    throw new Error("نشست حساب منقضی شده است؛ دوباره وارد IRAKODE شو.");
  }

  let execution;
  try {
    execution = await functions.createExecution({
      functionId: FUNCTION_ID,
      body: options.body === undefined ? "" : JSON.stringify(options.body),
      async: false,
      xpath: path,
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        "x-appwrite-user-jwt": jwt,
        ...(options.headers || {})
      }
    });
  } catch (cause) {
    const error = new Error(
      cause?.message || "ارتباط با Function بک‌اند IRAKODE در Appwrite برقرار نشد."
    );
    error.code = cause?.type || "APPWRITE_FUNCTION_REQUEST_FAILED";
    error.status = cause?.code;
    throw error;
  }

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
  submitForJudging: (challengeId, language, code) =>
    request("/api/judge/submit", {
      method: "POST", body: { challengeId, language, code }
    })
});
