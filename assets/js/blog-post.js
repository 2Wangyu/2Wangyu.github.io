import { mergePosts, loadLocalPosts } from "./blog-store.js?v=rn1230a";
import { BLOG_POSTS, findPost, isArticlePage } from "./blog-data.js?v=ruareview1230";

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

function renderNotFound(root) {
  document.title = "BLOG ENTRY NOT FOUND · 余旺";
  const section = element("section", "not-found");
  section.append(
    element("p", "eyebrow", "BLOG NOT FOUND / 404"),
    element("h1", "", "这篇记录暂时不存在"),
    element("p", "", "可能是链接发生变化，也可能这篇学习记录还在整理中。"),
  );
  const link = element("a", "text-link", "返回 BLOG  ↗");
  link.href = "blog.html";
  section.append(link);
  root.append(section);
}

function renderPost(root, post) {
  document.title = `${post.title} · BLOG`;
  const hero = element("section", "blog-post-hero");
  const meta = element("div", "detail-meta");
  meta.append(
    element("span", "", "BLOG ENTRY"),
    element("time", "", formatDate(post.date)),
    element("span", "", post.category),
  );
  const cover = element("img", "blog-post-cover");
  cover.src = post.cover;
  cover.alt = `${post.title}封面`;
  hero.append(meta, element("h1", "", post.title), element("p", "", post.summary), cover);

  const content = element("article", "blog-post-content");
  for (const [index, section] of post.content.entries()) {
    const block = element("section", "blog-post-content__section");
    block.append(element("span", "", String(index + 1).padStart(2, "0")), element("h2", "", section.heading));
    for (const paragraph of section.paragraphs) block.append(element("p", "", paragraph));
    content.append(block);
  }

  const footer = element("section", "blog-post-close");
  const tags = element("ul", "detail-tags");
  tags.setAttribute("aria-label", "文章标签");
  for (const tag of post.tags) tags.append(element("li", "", tag));
  const link = element("a", "text-link", "返回全部 BLOG  ↗");
  link.href = "blog.html";
  footer.append(tags, link);
  if (post.url?.startsWith("https://juejin.cn/")) {
    const source = element("a", "text-link", "在掘金打开原文 ↗");
    source.href = post.url;
    content.append(source);
  }
  root.append(hero, content, footer);
}

if (typeof document !== "undefined") {
  const root = document.querySelector("#blog-post");
  const slug = new URLSearchParams(location.search).get("id");
  const post = findPost(mergePosts(BLOG_POSTS, loadLocalPosts()), slug);
  if (isArticlePage(post?.url)) location.replace(post.url);
  else if (post) renderPost(root, post);
  else renderNotFound(root);
}
