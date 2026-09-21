import { BLOG_POSTS } from "./blog-data.js";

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
    for (const [index, post] of BLOG_POSTS.entries()) root.append(createBlogCard(post, index));
  }
}
