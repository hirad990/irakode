import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { config } from "./config.js";

function encryptionKey() {
  const key = Buffer.from(config.GIT_IDENTITY_ENCRYPTION_KEY, "base64");
  if (key.length !== 32) {
    throw new Error("GIT_IDENTITY_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  }
  return key;
}

export function encryptJson(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final()
  ]);
  const tag = cipher.getAuthTag();
  return [iv, tag, ciphertext].map((part) => part.toString("base64url")).join(".");
}

export function decryptJson(value) {
  const [ivText, tagText, bodyText] = String(value).split(".");
  if (!ivText || !tagText || !bodyText) throw new Error("Stored Git credentials are malformed.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  const body = Buffer.concat([
    decipher.update(Buffer.from(bodyText, "base64url")),
    decipher.final()
  ]);
  return JSON.parse(body.toString("utf8"));
}

export function randomSecret(bytes = 36) {
  return randomBytes(bytes).toString("base64url");
}
