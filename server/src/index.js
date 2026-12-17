import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { config } from "./config.js";
import { authenticateRequest, createRow, findRows, getRow, updateRow, Query } from "./appwrite.js";
import {
  createRepository, getGitCredentials, getGitIdentity, listRepositories, repositoryRequest, searchRepositories, toggleRepositoryStar
} from "./forgejo.js";
import { judgeSource } from "./judge0.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by IRAKODE API."));
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600
}));
app.use(express.json({ limit: "256kb" }));

app.get("/healthz", (_req, res) => res.json({ ok: true, service: "irakode-api" }));
app.get("/api/healthz", (_req, res) => res.json({ ok: true, service: "irakode-api" }));

const auth = authenticateRequest;
const judgeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 3,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.$id || req.ip,
  message: { error: "RATE_LIMITED", message: "در هر دقیقه حداکثر سه ارسال داوری مجاز است." }
});

const repoNameSchema = z.object({
  name: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/),
  description: z.string().max(350).optional().default(""),
  visibility: z.enum(["public", "private"]).default("private"),
  defaultBranch: z.string().trim().min(1).max(100).default("main"),
  initializeReadme: z.boolean().default(true),
  gitignore: z.string().max(80).optional().default(""),
  license: z.string().max(80).optional().default("")
});

const fileSchema = z.object({
  message: z.string().trim().min(1).max(180),
  content: z.string().min(1).max(120000),
  branch: z.string().max(100).optional(),
  sha: z.string().max(80).optional()
});

const testCaseSchema = z.object({
  stdin: z.string().max(12000),
  expectedOutput: z.string().max(12000)
});

app.get("/api/git/me", auth, async (req, res, next) => {
  try {
    const identity = await getGitIdentity(req.user);
    res.set("Cache-Control", "no-store");
    res.json({
      username: identity.username,
      publicUrl: config.FORGEJO_PUBLIC_URL
    });
  } catch (error) { next(error); }
});

app.get("/api/git/credentials", auth, async (req, res, next) => {
  try {
    const credentials = await getGitCredentials(req.user);
    res.set("Cache-Control", "no-store");
    res.json(credentials);
  } catch (error) { next(error); }
});

app.get("/api/git/repos", auth, async (req, res, next) => {
  try {
    res.json({ repositories: await listRepositories(req.user) });
  } catch (error) { next(error); }
});

app.post("/api/git/repos", auth, async (req, res, next) => {
  try {
    const input = repoNameSchema.parse(req.body);
    const repository = await createRepository(req.user, input);
    res.status(201).json({ repository });
  } catch (error) { next(error); }
});

function repositoryParams(req) {
  const owner = String(req.params.owner || "");
  const repo = String(req.params.repo || "");
  if (!/^[a-zA-Z0-9_.-]{1,40}$/.test(owner) || !/^[a-zA-Z0-9_.-]{1,100}$/.test(repo)) {
    const error = new Error("نشانی مخزن معتبر نیست.");
    error.status = 400;
    throw error;
  }
  return { owner, repo };
}

app.get("/api/git/repos/:owner/:repo", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const result = await repositoryRequest(req.user, owner, repo);
    res.json({ repository: result });
  } catch (error) { next(error); }
});

app.get("/api/git/repos/:owner/:repo/branches", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const branches = await repositoryRequest(req.user, owner, repo, "/branches?limit=100");
    res.json({ branches });
  } catch (error) { next(error); }
});

app.get("/api/git/repos/:owner/:repo/commits", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const query = new URLSearchParams();
    query.set("limit", "30");
    if (req.query.sha) query.set("sha", String(req.query.sha).slice(0, 100));
    const commits = await repositoryRequest(req.user, owner, repo, "/commits?" + query.toString());
    res.json({ commits });
  } catch (error) { next(error); }
});

app.get("/api/git/repos/:owner/:repo/contents", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const filePath = String(req.query.path || "").replace(/^\/+/, "");
    if (filePath.split("/").some((part) => part === "..")) {
      return res.status(400).json({ error: "INVALID_PATH", message: "مسیر فایل معتبر نیست." });
    }
    const query = new URLSearchParams();
    if (req.query.ref) query.set("ref", String(req.query.ref).slice(0, 100));
    const suffix = "/contents" + (filePath ? "/" + filePath.split("/").map(encodeURIComponent).join("/") : "") + (query.size ? "?" + query : "");
    const contents = await repositoryRequest(req.user, owner, repo, suffix);
    res.json({ contents });
  } catch (error) { next(error); }
});

app.post("/api/git/repos/:owner/:repo/files", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const input = z.object({
      path: z.string().trim().min(1).max(500),
      message: z.string().trim().min(1).max(180),
      content: z.string().max(120000),
      branch: z.string().trim().min(1).max(100),
      sha: z.string().max(80).optional()
    }).parse(req.body);
    const filePath = input.path.replace(/^\\/+/, "");
    if (filePath.split("/").some((part) => !part || part === "." || part === "..")) {
      return res.status(400).json({ error: "INVALID_PATH", message: "مسیر فایل معتبر نیست." });
    }
    const encoded = Buffer.from(input.content, "utf8").toString("base64");
    const result = await repositoryRequest(req.user, owner, repo,
      "/contents/" + filePath.split("/").map(encodeURIComponent).join("/"), {
        method: input.sha ? "PUT" : "POST",
        body: { message: input.message, content: encoded, branch: input.branch, ...(input.sha ? { sha: input.sha } : {}) }
      });
    res.json({ result });
  } catch (error) { next(error); }
});

app.post("/api/git/repos/:owner/:repo/branches", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const input = z.object({
      branchName: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9._/-]+$/),
      oldBranchName: z.string().trim().min(1).max(100).default("main")
    }).parse(req.body);
    const branch = await repositoryRequest(req.user, owner, repo, "/branches", {
      method: "POST",
      body: { new_branch_name: input.branchName, old_branch_name: input.oldBranchName }
    });
    res.status(201).json({ branch });
  } catch (error) { next(error); }
});

app.get("/api/git/repos/:owner/:repo/issues", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const state = ["open", "closed", "all"].includes(String(req.query.state)) ? String(req.query.state) : "open";
    const issues = await repositoryRequest(req.user, owner, repo, "/issues?state=" + state + "&type=issues&limit=50");
    res.json({ issues });
  } catch (error) { next(error); }
});

app.post("/api/git/repos/:owner/:repo/issues", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const input = z.object({
      title: z.string().trim().min(1).max(255),
      body: z.string().max(20000).optional().default("")
    }).parse(req.body);
    const issue = await repositoryRequest(req.user, owner, repo, "/issues", {
      method: "POST",
      body: input
    });
    res.status(201).json({ issue });
  } catch (error) { next(error); }
});

app.post("/api/git/repos/:owner/:repo/pulls", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const input = z.object({
      title: z.string().trim().min(1).max(255),
      head: z.string().trim().min(1).max(100),
      base: z.string().trim().min(1).max(100),
      body: z.string().max(20000).optional().default("")
    }).parse(req.body);
    if (input.head === input.base) {
      return res.status(400).json({ error: "INVALID_BRANCHES", message: "شاخهٔ مبدأ و مقصد باید متفاوت باشند." });
    }
    const pull = await repositoryRequest(req.user, owner, repo, "/pulls", { method: "POST", body: input });
    res.status(201).json({ pull });
  } catch (error) { next(error); }
});

app.get("/api/git/repos/:owner/:repo/pulls", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const pulls = await repositoryRequest(req.user, owner, repo, "/pulls?state=all&limit=50");
    res.json({ pulls });
  } catch (error) { next(error); }
});

app.get("/api/git/repos/:owner/:repo/releases", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    const releases = await repositoryRequest(req.user, owner, repo, "/releases?limit=50");
    res.json({ releases });
  } catch (error) { next(error); }
});

app.put("/api/git/repos/:owner/:repo/star", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    await toggleRepositoryStar(req.user, owner, repo, true);
    res.json({ starred: true });
  } catch (error) { next(error); }
});

app.delete("/api/git/repos/:owner/:repo/star", auth, async (req, res, next) => {
  try {
    const { owner, repo } = repositoryParams(req);
    await toggleRepositoryStar(req.user, owner, repo, false);
    res.json({ starred: false });
  } catch (error) { next(error); }
});

app.get("/api/git/explore", auth, async (req, res, next) => {
  try {
    const query = String(req.query.q || "").slice(0, 100);
    const repositories = await searchRepositories(query);
    res.json({ repositories });
  } catch (error) { next(error); }
});

app.post("/api/challenges/:challengeId/tests", auth, async (req, res, next) => {
  try {
    const challengeId = String(req.params.challengeId || "");
    if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(challengeId)) {
      return res.status(400).json({ error: "INVALID_CHALLENGE", message: "شناسهٔ تمرین معتبر نیست." });
    }

    const published = await getRow(config.APPWRITE_PUBLISHED_TABLE, challengeId);
    if (published.userId !== req.user.$id || published.contentType !== "challenge") {
      return res.status(403).json({ error: "NOT_CHALLENGE_OWNER", message: "فقط نویسندهٔ تمرین می‌تواند آزمون‌های مخفی آن را تنظیم کند." });
    }

    const input = z.object({
      testCases: z.array(testCaseSchema).min(1).max(config.MAX_JUDGE_CASES)
    }).parse(req.body);
    const serialized = JSON.stringify(input.testCases);
    if (Buffer.byteLength(serialized, "utf8") > 256 * 1024) {
      return res.status(413).json({ error: "TEST_CASES_TOO_LARGE", message: "حجم آزمون‌ها بیش از حد مجاز است." });
    }

    const matches = await findRows(config.APPWRITE_CHALLENGE_TESTS_TABLE, [
      Query.equal("challengeId", challengeId),
      Query.limit(1)
    ]);
    const rowData = {
      challengeId,
      ownerId: req.user.$id,
      testCases: serialized,
      testCount: input.testCases.length
    };
    if (matches[0]) {
      if (matches[0].ownerId !== req.user.$id) {
        return res.status(403).json({ error: "NOT_TEST_OWNER", message: "فقط نویسنده می‌تواند آزمون‌های مخفی را ویرایش کند." });
      }
      await updateRow(config.APPWRITE_CHALLENGE_TESTS_TABLE, matches[0].$id, rowData);
    } else {
      await createRow(config.APPWRITE_CHALLENGE_TESTS_TABLE, rowData, req.user.$id);
    }

    res.json({ saved: true, testCount: input.testCases.length, hidden: true });
  } catch (error) { next(error); }
});

app.post("/api/judge/submit", auth, judgeLimiter, async (req, res, next) => {
  try {
    const input = z.object({
      challengeId: z.string().min(1).max(64),
      language: z.enum(["Python", "Java", "C", "C++", "JavaScript"]),
      code: z.string().min(1).max(48 * 1024)
    }).parse(req.body);

    const matches = await findRows(config.APPWRITE_CHALLENGE_TESTS_TABLE, [
      Query.equal("challengeId", input.challengeId),
      Query.limit(1)
    ]);
    if (!matches[0]) {
      return res.status(409).json({
        error: "TESTS_NOT_CONFIGURED",
        message: "برای این تمرین هنوز آزمون مخفی تعریف نشده است؛ نتیجهٔ داوری تولید نشد."
      });
    }

    let testCases;
    try { testCases = JSON.parse(matches[0].testCases); }
    catch { throw new Error("Stored judge tests are invalid JSON."); }

    const result = await judgeSource(input.language, input.code, testCases);
    const challengeTitle = input.challengeId;
    const details = {
      verdict: result.verdict,
      score: result.score,
      passed: result.passed,
      total: result.total,
      executionTime: result.executionTime,
      memoryKb: result.memoryKb,
      cases: result.cases.map((test) => ({
        index: test.index,
        accepted: test.accepted,
        status: test.status,
        time: test.time,
        memoryKb: test.memoryKb,
        diagnostic: test.status === "Compilation Error" ? test.compileOutput : ""
      }))
    };

    const status = result.verdict === "Accepted" ? "accepted" :
      result.verdict === "Partial" ? "partial" :
      result.verdict === "Compilation Error" ? "compile_error" :
      result.verdict === "Time Limit Exceeded" ? "time_limit" :
      result.verdict === "Runtime Error" ? "runtime_error" : "wrong_answer";

    await createRow(config.APPWRITE_SUBMISSIONS_TABLE, {
      userId: req.user.$id,
      challengeId: input.challengeId,
      challengeTitle,
      language: input.language,
      code: input.code,
      status,
      notes: JSON.stringify(details)
    }, req.user.$id);

    res.json({ result: details });
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  if (error instanceof z.ZodError) {
    return res.status(400).json({ error: "VALIDATION_ERROR", message: error.issues[0]?.message || "ورودی معتبر نیست." });
  }
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
  if (status >= 500) console.error("[IRAKODE API]", error);
  res.status(status).json({
    error: error.code || "REQUEST_FAILED",
    message: status >= 500 ? "سرویس موقتاً با خطا روبه‌رو شد." : (error.message || "درخواست انجام نشد.")
  });
});

app.listen(config.PORT, () => {
  console.log("IRAKODE API listening on port " + config.PORT);
});
