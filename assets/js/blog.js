import { BLOG_POSTS, isArticlePage, setPostTitle } from "./blog-data.js?v=ppo1230d";
import { loadLocalPosts, mergePosts, searchPosts } from "./blog-store.js?v=1214f";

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

export function createBlogCard(post) {
  const link = element("a", "blog-card");
  const isExternal = /^https?:/.test(post.url ?? "");
  link.href = isExternal || isArticlePage(post.url) ? post.url : `blog-post.html?id=${encodeURIComponent(post.slug)}`;
  link.setAttribute("aria-label", `${isExternal ? "打开外部文章" : "阅读学习记录"}：${post.title}`);
  if (isExternal) {
    link.target = "_blank";
    link.rel = "noreferrer";
  }

  const meta = element("div", "blog-card__meta");
  const date = element("time", "", formatDate(post.date));
  date.dateTime = post.date;
  meta.append(
    element("span", "", post.theme ?? post.category),
    date,
  );

  const copy = element("div", "blog-card__copy");
  const heading = element("h2");
  setPostTitle(heading, post);
  copy.append(
    heading,
    element("p", "", post.summary),
  );

  const cover = element("img", "blog-card__cover");
  cover.src = post.slug === "hand-sim2real" && post.cover === "assets/images/hand-sim2real.svg"
    ? BLOG_POSTS.find(entry => entry.slug === post.slug).cover
    : post.cover;
  cover.alt = `${post.title}封面`;
  if (post.slug === "soda-pi05") {
    // The left half of the simulation frame holds the overhead camera.
    cover.style.width = "200%";
    cover.style.maxWidth = "none";
    cover.style.objectPosition = "left 78%";
  }
  const media = element("div", "blog-card__media");
  media.append(cover);

  const body = element("div", "blog-card__body");
  body.append(meta, copy, renderTags(post.tags), element("span", "blog-card__arrow", isExternal ? "去掘金阅读 ↗" : post.slug === "pick-mastery-v1" ? "看全部 9 篇连载 →" : post.slug === "soda-real" ? "看实拍与六篇手记 →" : post.slug === "hand-sim2real" ? "试试标定曲线 →" : post.slug === "jaka" ? "看现场与开发笔记 →" : "阅读实验复盘 →"));
  link.append(media, body);
  return link;
}

// mergePosts supplies descending publication dates. Filtering keeps that order.
export function renderTimeline(root, posts) {
  const rows = [];
  let year;
  for (const post of posts) {
    const nextYear = post.date.slice(0, 4);
    if (year !== nextYear) {
      year = nextYear;
      rows.push(element("div", "timeline-year", year));
    }
    rows.push(createBlogCard(post));
  }
  root.classList.add("post-timeline");
  root.replaceChildren(...rows);
}

if (typeof document !== "undefined") {
  const root = document.querySelector("#blog-list");
  if (root) {
    const allPosts = mergePosts(BLOG_POSTS, loadLocalPosts()).filter(
      (post) => post.slug !== "learning-log-start" && post.title !== "从今天开始，记录学习的轨迹",
    );
    const searchInput = document.querySelector("#blog-search");
    const count = document.querySelector("#blog-count");

    const archive = document.querySelector("#blog-archive");
    const tags = document.querySelector("#blog-tags");
    const reset = document.querySelector("#reset-posts");
    const empty = document.querySelector("#blog-empty");
    const months = new Set(allPosts.map(p => p.date.slice(0, 7)));
    for (const month of months) archive.add(new Option(month.replace("-", " 年 ") + " 月", month));
    for (const tag of new Set(allPosts.flatMap(p => p.tags ?? []))) tags.add(new Option(tag, tag));

    function render() {
      const matches = searchPosts(allPosts, searchInput.value).filter(p =>
        p.date.startsWith(archive.value) && (!tags.value || p.tags?.includes(tags.value)));
      renderTimeline(root, matches);
      empty.hidden = matches.length > 0;
      count.textContent = '共 ' + matches.length + ' 篇';
      reset.setAttribute("aria-pressed", String(!(tags.value || archive.value || searchInput.value)));
    }
    function showAll() {
      searchInput.value = tags.value = archive.value = "";
      render();
    }
    reset.addEventListener("click", showAll);
    empty.querySelector("button").addEventListener("click", showAll);
    for (const control of [archive, tags, searchInput]) control.addEventListener("input", render);
    render();
  }
}
