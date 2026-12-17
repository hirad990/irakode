import { account } from "./appwrite";

const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
const IS_GITHUB_PAGES = typeof window !== "undefined" && /(^|\.)github\.io$/i.test(window.location.hostname);

async function request(path, options = {}) {
  if (!API_BASE_URL && IS_GITHUB_PAGES) {
    const error = new Error(
      "آدرس بک‌اند IRAKODE تنظیم نشده است. در GitHub → Settings → Secrets and variables → Actions → Variables، متغیر VITE_API_BASE_URL را با آدرس اصلی سرور API (مثلاً https://api.example.com، بدون /api) بساز و سایت را دوباره منتشر کن."
    );
    error.code = "API_BASE_URL_MISSING";
    throw error;
  }

  let jwt;
  try {
    const session = await account.createJWT();
    jwt = session.jwt;
  } catch {
    throw new Error("نشست حساب منقضی شده است؛ دوباره وارد IRAKODE شو.");
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method: options.method || "GET",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "Authorization": "Bearer " + jwt,
        ...(options.headers || {})
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store"
    });
  } catch {
    throw new Error("سرور IRAKODE در دسترس نیست. آدرس API و اتصال سرور را بررسی کن.");
  }

  let payload = {};
  try { payload = await response.json(); } catch {}
  if (!response.ok) {
    const error = new Error(payload.message || "درخواست به سرور IRAKODE انجام نشد.");
    error.status = response.status;
    error.code = payload.error || "API_ERROR";
    throw error;
  }
  return payload;
}

const repoPath = (owner, repo) =>
  "/api/git/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);

export const platformApi = Object.freeze({
  baseUrl: API_BASE_URL,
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
