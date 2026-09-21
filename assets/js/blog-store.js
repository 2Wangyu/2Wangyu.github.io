export const BLOG_STORAGE_KEY = "yuwang-blog-posts";

export function loadLocalPosts(storage = globalThis.localStorage) {
  if (!storage) return [];
  try {
    const value = JSON.parse(storage.getItem(BLOG_STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveLocalPosts(posts, storage = globalThis.localStorage) {
  if (!storage) return;
  storage.setItem(BLOG_STORAGE_KEY, JSON.stringify(posts));
}

export function mergePosts(builtInPosts, localPosts) {
  const merged = new Map();
  for (const post of builtInPosts) merged.set(post.slug, post);
  for (const post of localPosts) merged.set(post.slug, post);
  return [...merged.values()].sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function searchableText(post) {
  const body = (post.content ?? []).flatMap((section) => [section.heading, ...(section.paragraphs ?? [])]);
  return [post.title, post.category, post.summary, ...(post.tags ?? []), ...body].join(" ").toLocaleLowerCase();
}

export function searchPosts(posts, query) {
  const normalized = String(query ?? "").trim().toLocaleLowerCase();
  if (!normalized) return posts;
  return posts.filter((post) => searchableText(post).includes(normalized));
}
