export const BLOG_STORAGE_KEY = "yuwang-blog-posts";
const RETIRED_POST_SLUGS = new Set(["learning-log-start"]);
const RETIRED_POST_TITLES = new Set(["从今天开始，记录学习的轨迹"]);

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
  for (const post of localPosts) {
    if (!RETIRED_POST_SLUGS.has(post.slug) && !RETIRED_POST_TITLES.has(post.title)) merged.set(post.slug, post);
  }
  return [...merged.values()].sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function searchableText(post) {
  const body = (post.content ?? []).flatMap((section) => [section.heading, ...(section.paragraphs ?? [])]);
  return [post.date, post.title, post.category, post.theme, post.summary, ...(post.tags ?? []), ...(post.searchTerms ?? []), ...body].join(" ").toLocaleLowerCase();
}

export function searchPosts(posts, query) {
  const normalized = String(query ?? "").trim().toLocaleLowerCase();
  if (!normalized) return posts;
  const terms = normalized.split(/\s+/);
  return posts.filter(post => {
    const text = searchableText(post);
    return terms.every(term => text.includes(term));
  });
}
