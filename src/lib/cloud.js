import {
  APPWRITE_CONFIG, ID, Permission, Query, Role,
  TABLES, ownerPermissions, publicPostPermissions, tablesDB
} from "./appwrite";

const db = APPWRITE_CONFIG.databaseId;

async function listRows(tableId, queries) {
  const result = await tablesDB.listRows({
    databaseId: db,
    tableId,
    queries
  });
  return result.rows || [];
}

export async function listOwnedRows(tableId, userId, limit = 100) {
  return listRows(tableId, [
    Query.equal("userId", userId),
    Query.orderDesc("$createdAt"),
    Query.limit(limit)
  ]);
}

export async function createOwnedRow(tableId, userId, data) {
  return tablesDB.createRow({
    databaseId: db,
    tableId,
    rowId: ID.unique(),
    data: { ...data, userId },
    permissions: ownerPermissions(userId)
  });
}

export async function updateOwnedRow(tableId, rowId, data) {
  return tablesDB.updateRow({
    databaseId: db,
    tableId,
    rowId,
    data
  });
}

export async function deleteOwnedRow(tableId, rowId) {
  return tablesDB.deleteRow({
    databaseId: db,
    tableId,
    rowId
  });
}

export async function loadWorkspace(user) {
  const userId = user.$id;
  const [profiles, projects, submissions, progress, posts, publishedContent] = await Promise.all([
    listOwnedRows(TABLES.profiles, userId, 5),
    listOwnedRows(TABLES.projects, userId),
    listOwnedRows(TABLES.submissions, userId),
    listOwnedRows(TABLES.learningProgress, userId),
    listPublicPosts(),
    listPublicContent()
  ]);

  let profile = profiles[0] || null;
  if (!profile) {
    try {
      profile = await createOwnedRow(TABLES.profiles, userId, {
        displayName: user.name || "توسعه‌دهنده",
        handle: "",
        bio: "در حال ساختن چیزهای تازه.",
        avatarUrl: "",
        websiteUrl: ""
      });
    } catch (error) {
      // If another tab created the profile simultaneously, read it again.
      const retry = await listOwnedRows(TABLES.profiles, userId, 5);
      if (retry[0]) profile = retry[0];
      else throw error;
    }
  }

  return { profile, projects, submissions, progress, posts, publishedContent };
}

export async function saveProfile(user, profile, existingRowId) {
  const data = {
    displayName: String(profile.displayName || user.name || "توسعه‌دهنده").slice(0, 128),
    handle: String(profile.handle || "").slice(0, 32),
    bio: String(profile.bio || "").slice(0, 16000),
    avatarUrl: String(profile.avatarUrl || "").slice(0, 512),
    websiteUrl: String(profile.websiteUrl || "").slice(0, 512)
  };

  if (existingRowId) {
    return updateOwnedRow(TABLES.profiles, existingRowId, data);
  }
  return createOwnedRow(TABLES.profiles, user.$id, data);
}

export async function saveLearningProgress(userId, track, lessonIndex, completed) {
  const existing = await listRows(TABLES.learningProgress, [
    Query.equal("userId", userId),
    Query.equal("trackId", track.id),
    Query.equal("lessonIndex", lessonIndex),
    Query.limit(1)
  ]);

  const data = {
    userId,
    trackId: track.id,
    lessonIndex,
    lessonTitle: track.lessons[lessonIndex],
    completed,
    completedAt: completed ? new Date().toISOString() : null
  };

  if (existing[0]) {
    return updateOwnedRow(TABLES.learningProgress, existing[0].$id, {
      lessonTitle: data.lessonTitle,
      completed: data.completed,
      completedAt: data.completedAt
    });
  }

  return createOwnedRow(TABLES.learningProgress, userId, data);
}

export async function createCommunityPost(user, content) {
  return tablesDB.createRow({
    databaseId: db,
    tableId: TABLES.communityPosts,
    rowId: ID.unique(),
    data: {
      userId: user.$id,
      authorName: user.name || "توسعه‌دهنده",
      content: String(content).slice(0, 16000),
      visibility: "public"
    },
    permissions: publicPostPermissions(user.$id)
  });
}

export async function listPublicPosts(limit = 100) {
  return listRows(TABLES.communityPosts, [
    Query.equal("visibility", "public"),
    Query.orderDesc("$createdAt"),
    Query.limit(limit)
  ]);
}

export async function deleteCommunityPost(rowId) {
  return deleteOwnedRow(TABLES.communityPosts, rowId);
}

export function isOwnedBy(row, userId) {
  return Boolean(row && userId && row.userId === userId);
}

export async function listPublicContent(limit = 100) {
  return listRows(TABLES.publishedContent, [
    Query.equal("visibility", "public"),
    Query.orderDesc("$createdAt"),
    Query.limit(limit)
  ]);
}

export async function createPublishedContent(user, payload) {
  const title = String(payload.title || "").trim();
  const summary = String(payload.summary || "").trim();
  const body = String(payload.body || "").trim();
  if (!title || !summary || !body) throw new Error("عنوان، توضیح کوتاه و متن محتوا الزامی است.");
  return tablesDB.createRow({
    databaseId: db,
    tableId: TABLES.publishedContent,
    rowId: ID.unique(),
    data: {
      userId: user.$id,
      authorName: String(user.name || "توسعه‌دهنده").slice(0, 128),
      contentType: payload.contentType === "tutorial" ? "tutorial" : "challenge",
      title: title.slice(0, 160),
      summary: summary.slice(0, 2000),
      body: body.slice(0, 50000),
      language: String(payload.language || "").slice(0, 32),
      difficulty: String(payload.difficulty || "مقدماتی").slice(0, 24),
      starterCode: String(payload.starterCode || "").slice(0, 12000),
      testCases: "[]",
      visibility: "public"
    },
    permissions: publicPostPermissions(user.$id)
  });
}
