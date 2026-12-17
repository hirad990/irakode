import { config } from "./config.js";

const finalStatuses = new Set([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
let languageCache = { expiresAt: 0, ids: new Map() };

function judgeHeaders() {
  return {
    "Content-Type": "application/json",
    "Accept": "application/json",
    "X-Auth-Token": config.JUDGE0_AUTH_TOKEN
  };
}

async function judgeRequest(path, options = {}) {
  const response = await fetch(new URL(path, config.JUDGE0_URL), {
    ...options,
    headers: { ...judgeHeaders(), ...(options.headers || {}) },
    signal: AbortSignal.timeout(15000)
  });
  const bodyText = await response.text();
  let body;
  try { body = bodyText ? JSON.parse(bodyText) : {}; } catch { body = { error: bodyText }; }
  if (!response.ok) {
    const error = new Error(body.error || "Judge0 request failed.");
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function getLanguageId(language) {
  if (Date.now() > languageCache.expiresAt) {
    const languages = await judgeRequest("/languages/");
    const ids = new Map();
    const patterns = {
      Python: /^Python(?:\s|$|\()/i,
      JavaScript: /^JavaScript(?:\s|$|\()/i,
      Java: /^Java(?:\s|$|\()/i,
      "C++": /^C\+\+(?:\s|$|\()/i,
      C: /^C(?:\s|$|\()/i
    };
    for (const [label, pattern] of Object.entries(patterns)) {
      const match = languages.find((item) => pattern.test(item.name || ""));
      if (match) ids.set(label, match.id);
    }
    languageCache = { expiresAt: Date.now() + 10 * 60 * 1000, ids };
  }
  const id = languageCache.ids.get(language);
  if (!id) throw new Error("این زبان در نسخهٔ نصب‌شدهٔ Judge0 فعال نیست: " + language);
  return id;
}

async function submitCase(languageId, sourceCode, testCase) {
  const created = await judgeRequest("/submissions?base64_encoded=false&wait=false", {
    method: "POST",
    body: JSON.stringify({
      language_id: languageId,
      source_code: sourceCode,
      stdin: testCase.stdin,
      expected_output: testCase.expectedOutput,
      cpu_time_limit: config.JUDGE_CPU_SECONDS,
      cpu_extra_time: 0.5,
      wall_time_limit: Math.max(4, config.JUDGE_CPU_SECONDS * 2.5),
      memory_limit: config.JUDGE_MEMORY_KB,
      max_file_size: 1024,
      enable_network: false
    })
  });
  if (!created.token) throw new Error("Judge0 did not return a submission token.");
  return created.token;
}

async function pollSubmission(token, deadline) {
  while (Date.now() < deadline) {
    const result = await judgeRequest("/submissions/" + encodeURIComponent(token) + "?base64_encoded=false&fields=status,stdout,stderr,compile_output,message,time,memory");
    const statusId = result.status?.id;
    if (finalStatuses.has(statusId)) return result;
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  return {
    status: { id: 5, description: "Time Limit Exceeded" },
    stdout: null,
    stderr: null,
    compile_output: null,
    time: null,
    memory: null
  };
}

async function mapLimit(values, limit, worker) {
  const results = new Array(values.length);
  let next = 0;
  async function run() {
    while (true) {
      const index = next++;
      if (index >= values.length) return;
      results[index] = await worker(values[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, values.length) }, run));
  return results;
}

function safeText(value, max = 1200) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export async function judgeSource(language, sourceCode, testCases) {
  if (typeof sourceCode !== "string" || !sourceCode.trim()) {
    const error = new Error("کد خالی است.");
    error.status = 400;
    throw error;
  }
  if (Buffer.byteLength(sourceCode, "utf8") > 48 * 1024) {
    const error = new Error("حجم کد از ۴۸ کیلوبایت بیشتر است.");
    error.status = 413;
    throw error;
  }
  if (!Array.isArray(testCases) || testCases.length < 1 || testCases.length > config.MAX_JUDGE_CASES) {
    const error = new Error("تعداد آزمون‌های مخفی باید بین ۱ تا " + config.MAX_JUDGE_CASES + " باشد.");
    error.status = 400;
    throw error;
  }

  const languageId = await getLanguageId(language);
  const deadline = Date.now() + config.JUDGE_TIMEOUT_MS;
  const tokens = await mapLimit(testCases, 6, async (testCase) => {
    return submitCase(languageId, sourceCode, testCase);
  });
  const results = await mapLimit(tokens, 6, async (token) => pollSubmission(token, deadline));

  const cases = results.map((result, index) => ({
    index: index + 1,
    accepted: result.status?.id === 3,
    status: result.status?.description || "Unknown",
    time: result.time ? Number(result.time) : null,
    memoryKb: Number.isFinite(result.memory) ? result.memory : null,
    compileOutput: safeText(result.compile_output),
    stderr: safeText(result.stderr),
    stdout: safeText(result.stdout)
  }));

  const passed = cases.filter((item) => item.accepted).length;
  const total = cases.length;
  const score = Math.round((passed / total) * 100);
  const compileError = cases.some((item) => item.status === "Compilation Error");
  const runtimeError = cases.some((item) => item.status === "Runtime Error");
  const timeLimit = cases.some((item) => item.status === "Time Limit Exceeded");
  const memoryLimit = cases.some((item) => item.status === "Memory Limit Exceeded");
  const internalError = cases.some((item) => ["Internal Error", "Exec Format Error", "System Error"].includes(item.status));
  const verdict = passed === total ? "Accepted" :
    compileError ? "Compilation Error" :
    timeLimit ? "Time Limit Exceeded" :
    memoryLimit ? "Memory Limit Exceeded" :
    runtimeError ? "Runtime Error" :
    internalError ? "Internal Error" :
    passed > 0 ? "Partial" : "Wrong Answer";
  const executionTimes = cases.map((item) => item.time).filter(Number.isFinite);
  const memories = cases.map((item) => item.memoryKb).filter(Number.isFinite);

  return {
    verdict,
    score,
    passed,
    total,
    executionTime: executionTimes.length ? Math.max(...executionTimes) : null,
    memoryKb: memories.length ? Math.max(...memories) : null,
    cases
  };
}
