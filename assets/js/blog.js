import { BLOG_POSTS } from "./blog-data.js";
import { loadLocalPosts, mergePosts, searchPosts } from "./blog-store.js";

function element(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

function renderTags(tags) {
  const list = element("ul", "blog-tags");
  list.setAttribute("aria-label", "文章标签");
  for (const tag of tags) list.append(element("li", "", tag));
  return list;
}

export function createBlogCard(post, index) {
  const link = element("a", "blog-card");
  link.href = `blog-post.html?id=${encodeURIComponent(post.slug)}`;
  link.setAttribute("aria-label", `阅读学习记录：${post.title}`);

  const meta = element("div", "blog-card__meta");
  meta.append(
    element("span", "", `LOG / ${String(index + 1).padStart(2, "0")}`),
    element("time", "", formatDate(post.date)),
  );

  const copy = element("div", "blog-card__copy");
  copy.append(
    element("p", "eyebrow", post.category),
    element("h2", "", post.title),
    element("p", "", post.summary),
  );

  link.append(meta, copy, renderTags(post.tags), element("span", "blog-card__arrow", "↗"));
  return link;
}

if (typeof document !== "undefined") {
  const root = document.querySelector("#blog-list");
  if (root) {
    const allPosts = mergePosts(BLOG_POSTS, loadLocalPosts());
    const searchInput = document.querySelector("#blog-search");
    const count = document.querySelector("#blog-count");

    const render = (posts) => {
      root.replaceChildren();
      for (const [index, post] of posts.entries()) root.append(createBlogCard(post, index));
      const empty = document.querySelector("#blog-empty");
      if (empty) empty.hidden = posts.length > 0;
      if (count) count.textContent = `${String(posts.length).padStart(2, "0")} POSTS`;
    };

    const archive = document.querySelector("#blog-archive-list");
    const tags = document.querySelector("#blog-tags-list");
    const archiveCounts = new Map();
    const tagCounts = new Map();
    for (const post of allPosts) {
      archiveCounts.set(post.date.slice(0, 7), (archiveCounts.get(post.date.slice(0, 7)) ?? 0) + 1);
      for (const tag of post.tags ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
    const filterLink = (label, query, countValue) => {
      const link = element("button", "blog-filter");
      link.type = "button";
      link.textContent = `${label}  ${countValue}`;
      link.addEventListener("click", () => { searchInput.value = query; render(searchPosts(allPosts, query)); });
      return link;
    };
    archive?.replaceChildren(...[...archiveCounts].map(([month, value]) => filterLink(month, month, value)));
    tags?.replaceChildren(...[...tagCounts].map(([tag, value]) => filterLink(tag, tag, value)));

    render(allPosts);
    searchInput?.addEventListener("input", () => render(searchPosts(allPosts, searchInput.value)));
  }
}
