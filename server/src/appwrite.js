import {
  Account, Client, ID, Permission, Query, Role, TablesDB
} from "node-appwrite";
import { config } from "./config.js";

const adminClient = new Client()
  .setEndpoint(config.APPWRITE_ENDPOINT)
  .setProject(config.APPWRITE_PROJECT_ID)
  .setKey(config.APPWRITE_API_KEY);

export const adminAccount = new Account(adminClient);
export const tables = new TablesDB(adminClient);

export async function authenticateRequest(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: "AUTH_REQUIRED", message: "برای ادامه وارد حساب IRAKODE شو." });
  }

  try {
    const jwtClient = new Client()
      .setEndpoint(config.APPWRITE_ENDPOINT)
      .setProject(config.APPWRITE_PROJECT_ID)
      .setJWT(match[1]);
    const account = new Account(jwtClient);
    req.user = await account.get();
    return next();
  } catch {
    return res.status(401).json({ error: "AUTH_INVALID", message: "نشست حساب معتبر نیست؛ دوباره وارد شو." });
  }
}

export async function getRow(tableId, rowId) {
  return tables.getRow({
    databaseId: config.APPWRITE_DATABASE_ID,
    tableId,
    rowId
  });
}

export async function findRows(tableId, queries = []) {
  const result = await tables.listRows({
    databaseId: config.APPWRITE_DATABASE_ID,
    tableId,
    queries
  });
  return result.rows || [];
}

export async function createRow(tableId, data, ownerId = null) {
  const permissions = ownerId ? [
    Permission.read(Role.user(ownerId)),
    Permission.update(Role.user(ownerId)),
    Permission.delete(Role.user(ownerId))
  ] : [];
  return tables.createRow({
    databaseId: config.APPWRITE_DATABASE_ID,
    tableId,
    rowId: ID.unique(),
    data,
    permissions
  });
}

export async function updateRow(tableId, rowId, data) {
  return tables.updateRow({
    databaseId: config.APPWRITE_DATABASE_ID,
    tableId,
    rowId,
    data
  });
}

export { Query };
