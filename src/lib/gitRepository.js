import git from "isomorphic-git";
import LightningFS from "@isomorphic-git/lightning-fs";

const fs = new LightningFS("irakode-local-git");
const pfs = fs.promises;
const DIR = "/workspace";

async function ensureRepository() {
  try {
    await git.getConfig({ fs: pfs, dir: DIR, path: "core.repositoryformatversion" });
  } catch {
    await git.init({ fs: pfs, dir: DIR, defaultBranch: "main" });
  }
}

export async function commitWorkspaceFile(fileName, content, message, author) {
  await ensureRepository();
  const safeName = String(fileName || "main.txt").replace(/^\/+|\.\./g, "").replace(/[^\w.-]/g, "-");
  await pfs.writeFile(DIR + "/" + safeName, content, "utf8");
  await git.add({ fs: pfs, dir: DIR, filepath: safeName });
  const sha = await git.commit({
    fs: pfs,
    dir: DIR,
    message: String(message || "Update " + safeName).slice(0, 180),
    author: {
      name: String(author?.name || "IRAKODE Developer").slice(0, 100),
      email: String(author?.email || "developer@irakode.local").slice(0, 160)
    }
  });
  const log = await git.log({ fs: pfs, dir: DIR, depth: 30 });
  return { sha, fileName: safeName, log: log.map((entry) => ({
    oid: entry.oid,
    message: entry.commit.message,
    date: new Date(entry.commit.author.timestamp * 1000).toISOString(),
    author: entry.commit.author.name
  })) };
}

export async function readWorkspaceHistory() {
  await ensureRepository();
  const log = await git.log({ fs: pfs, dir: DIR, depth: 30 });
  return log.map((entry) => ({
    oid: entry.oid,
    message: entry.commit.message,
    date: new Date(entry.commit.author.timestamp * 1000).toISOString(),
    author: entry.commit.author.name
  }));
}
