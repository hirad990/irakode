import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4100),
  APPWRITE_ENDPOINT: z.string().url(),
  APPWRITE_PROJECT_ID: z.string().min(1),
  APPWRITE_API_KEY: z.string().min(1),
  APPWRITE_DATABASE_ID: z.string().default("irakode"),
  APPWRITE_GIT_IDENTITIES_TABLE: z.string().default("git_identities"),
  APPWRITE_CHALLENGE_TESTS_TABLE: z.string().default("challenge_test_cases"),
  APPWRITE_SUBMISSIONS_TABLE: z.string().default("submissions"),
  APPWRITE_PUBLISHED_TABLE: z.string().default("published_content"),
  GIT_IDENTITY_ENCRYPTION_KEY: z.string().min(1),
  FORGEJO_INTERNAL_URL: z.string().url(),
  FORGEJO_PUBLIC_URL: z.string().url(),
  FORGEJO_ADMIN_TOKEN: z.string().min(1),
  JUDGE0_URL: z.string().url(),
  JUDGE0_AUTH_TOKEN: z.string().min(1),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  MAX_JUDGE_CASES: z.coerce.number().int().min(1).max(30).default(25),
  JUDGE_TIMEOUT_MS: z.coerce.number().int().min(5000).max(90000).default(45000),
  JUDGE_CPU_SECONDS: z.coerce.number().min(0.5).max(3).default(2),
  JUDGE_MEMORY_KB: z.coerce.number().int().min(32768).max(256000).default(128000)
}).passthrough();

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const missing = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
  throw new Error("Invalid IRAKODE API environment: " + missing);
}

export const config = Object.freeze({
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean)
});
