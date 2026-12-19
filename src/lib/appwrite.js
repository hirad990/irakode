import { Account, Client, Functions, ID, Permission, Query, Role, TablesDB } from "appwrite";

export const APPWRITE_CONFIG = Object.freeze({
  endpoint: "https://fra.cloud.appwrite.io/v1",
  projectId: "6b23b18f003941918742",
  databaseId: "irakode",
  apiFunctionId: "irakode-api"
});

export const TABLES = Object.freeze({
  profiles: "profiles",
  projects: "projects",
  submissions: "submissions",
  learningProgress: "learning_progress",
  communityPosts: "community_posts",
  publishedContent: "published_content"
});

export const client = new Client()
  .setEndpoint(APPWRITE_CONFIG.endpoint)
  .setProject(APPWRITE_CONFIG.projectId);

export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const functions = new Functions(client);

export { ID, Permission, Query, Role };

export function ownerPermissions(userId) {
  return [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId))
  ];
}

export function publicPostPermissions(userId) {
  return [
    Permission.read(Role.any()),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId))
  ];
}
