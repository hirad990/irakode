import { config } from "./config.js";
import { createRow, findRows, Query } from "./appwrite.js";
import { decryptJson, encryptJson, randomSecret } from "./crypto.js";

function basicAuth(username, password) {
  return "Basic " + Buffer.from(username + ":" + password).toString("base64");
}

async function forgejoRequest(path, identity, options = {}) {
  const url = new URL("/api/v1" + path, config.FORGEJO_INTERNAL_URL);
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  headers.set("Authorization", basicAuth(identity.username, identity.password));
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(url, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(20000)
  });

  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { message: text.slice(0, 1000) }; }
  if (!response.ok) {
    const message = body?.message || body?.error || "Forgejo request failed.";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return body;
}

async function createForgejoUser(user, username, password) {
  const url = new URL("/api/v1/admin/users", config.FORGEJO_INTERNAL_URL);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": "token " + config.FORGEJO_ADMIN_TOKEN,
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    body: JSON.stringify({
      username,
      email: user.email || (user.$id + "@users.irakode.invalid"),
      password,
      full_name: String(user.name || username).slice(0, 100),
      must_change_password: false,
      send_notify: false,
      visibility: "private"
    }),
    signal: AbortSignal.timeout(20000)
  });
  if (response.ok || response.status === 201) return;
  const text = await response.text();
  if (response.status === 409) {
    const error = new Error("A Forgejo account already exists for this IRAKODE identity.");
    error.status = 409;
    throw error;
  }
  throw new Error("Could not provision the private repository identity: " + text.slice(0, 300));
}

export async function getGitIdentity(user) {
  const matches = await findRows(config.APPWRITE_GIT_IDENTITIES_TABLE, [
    Query.equal("userId", user.$id),
    Query.limit(1)
  ]);

  if (matches[0]) {
    const credentials = decryptJson(matches[0].credentialCiphertext);
    return {
      rowId: matches[0].$id,
      username: matches[0].forgejoUsername,
      password: credentials.password
    };
  }

  const baseName = String(user.name || user.email?.split("@")[0] || "developer")
    .toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9_-]/g, "").replace(/^[-_]+|[-_]+$/g, "").slice(0, 24) || "developer";
  const username = (baseName + "_" + user.$id.slice(-6)).slice(0, 38);
  const password = randomSecret(48);
  await createForgejoUser(user, username, password);

  const row = await createRow(config.APPWRITE_GIT_IDENTITIES_TABLE, {
    userId: user.$id,
    forgejoUsername: username,
    credentialCiphertext: encryptJson({ password }),
    status: "active"
  });

  return { rowId: row.$id, username, password };
}

export async function listRepositories(user) {
  const identity = await getGitIdentity(user);
  const repos = await forgejoRequest("/user/repos?limit=100&sort=updated", identity);
  return (Array.isArray(repos) ? repos : []).map((repo) => sanitizeRepository(repo));
}

export async function createRepository(user, payload) {
  const identity = await getGitIdentity(user);
  const result = await forgejoRequest("/user/repos", identity, {
    method: "POST",
    body: {
      name: payload.name,
      description: payload.description || "",
      private: payload.visibility !== "public",
      auto_init: payload.initializeReadme !== false,
      default_branch: payload.defaultBranch || "main",
      gitignores: payload.gitignore || "",
      license: payload.license || "",
      trust_model: "committer"
    }
  });
  return sanitizeRepository(result);
}

async function forgejoPublicRequest(path, options = {}) {
  const url = new URL("/api/v1" + path, config.FORGEJO_INTERNAL_URL);
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  const response = await fetch(url, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: AbortSignal.timeout(20000)
  });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { message: text.slice(0, 1000) }; }
  if (!response.ok) {
    const error = new Error(body?.message || "مخزن عمومی پیدا نشد یا قابل دسترسی نیست.");
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function repositoryRequest(user, owner, repo, suffix = "", options = {}) {
  const identity = await getGitIdentity(user);
  const cleanOwner = encodeURIComponent(owner);
  const cleanRepo = encodeURIComponent(repo);
  const path = "/repos/" + cleanOwner + "/" + cleanRepo + suffix;
  if (owner === identity.username) return forgejoRequest(path, identity, options);
  if (options.method && options.method !== "GET") {
    const error = new Error("برای ویرایش مخزن کاربر دیگر باید عضو مخزن باشی.");
    error.status = 403;
    throw error;
  }
  return forgejoPublicRequest(path, options);
}

export async function searchRepositories(query = "") {
  const url = new URL("/api/v1/repos/search", config.FORGEJO_INTERNAL_URL);
  url.searchParams.set("limit", "50");
  url.searchParams.set("sort", "updated");
  if (query) url.searchParams.set("q", query);
  const response = await fetch(url, {
    headers: { "Accept": "application/json" },
    signal: AbortSignal.timeout(20000)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.message || "جست‌وجوی مخزن‌ها انجام نشد.");
    error.status = response.status;
    throw error;
  }
  return (body.data || []).map(sanitizeRepository);
}

export async function toggleRepositoryStar(user, owner, repo, starred) {
  const identity = await getGitIdentity(user);
  const path = "/api/v1/user/starred/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);
  const url = new URL(path, config.FORGEJO_INTERNAL_URL);
  const response = await fetch(url, {
    method: starred ? "PUT" : "DELETE",
    headers: {
      "Accept": "application/json",
      "Authorization": basicAuth(identity.username, identity.password)
    },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok && response.status !== 204) {
    const error = new Error("تغییر وضعیت ستارهٔ مخزن انجام نشد.");
    error.status = response.status;
    throw error;
  }
  return { starred };
}

export async function getGitCredentials(user) {
  const identity = await getGitIdentity(user);
  return {
    username: identity.username,
    password: identity.password,
    host: new URL(config.FORGEJO_PUBLIC_URL).host,
    cloneHint: "برای clone و push از HTTPS استفاده کن و رمز اتصال IRAKODE را به‌عنوان password وارد کن."
  };
}

export function sanitizeRepository(repo) {
  const cloneBase = config.FORGEJO_PUBLIC_URL.replace(/\/$/, "");
  const fullName = repo.full_name || [repo.owner?.login || repo.owner?.username, repo.name].filter(Boolean).join("/");
  return {
    id: repo.id,
    name: repo.name,
    fullName,
    owner: repo.owner?.login || repo.owner?.username || "",
    description: repo.description || "",
    private: Boolean(repo.private),
    fork: Boolean(repo.fork),
    archived: Boolean(repo.archived),
    defaultBranch: repo.default_branch || "main",
    language: repo.language || "",
    stars: repo.stars_count || repo.stars || 0,
    forks: repo.forks_count || repo.forks || 0,
    openIssues: repo.open_issues_count || 0,
    createdAt: repo.created_at,
    updatedAt: repo.updated_at,
    htmlUrl: cloneBase + "/" + fullName,
    cloneUrl: cloneBase + "/" + fullName + ".git",
    sshUrl: "git@" + new URL(cloneBase).host + ":" + fullName + ".git"
  };
}
