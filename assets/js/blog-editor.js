import { BLOG_POSTS } from "./blog-data.js?v=ruareview1230";
import { BLOG_STORAGE_KEY, loadLocalPosts, mergePosts, saveLocalPosts } from "./blog-store.js?v=rn1230a";

const form = document.querySelector("#blog-editor-form");
const fields = Object.fromEntries(["slug", "title", "date", "category", "theme", "cover", "summary", "tags", "content"].map((id) => [id, document.querySelector(`#post-${id}`)]));
const status = document.querySelector("#editor-status");
const deleteButton = document.querySelector("#delete-post");

function slugify(value) {
  return `${value}`.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `log-${Date.now()}`;
}

function postToForm(post) {
  fields.slug.value = post.slug;
  fields.title.value = post.title;
  fields.date.value = post.date;
  fields.category.value = post.category;
  fields.theme.value = post.theme ?? post.category;
  fields.cover.value = post.cover ?? "assets/images/blog-learning.svg";
  fields.summary.value = post.summary;
  fields.tags.value = post.tags.join(", ");
  fields.content.value = post.content.flatMap((section) => section.paragraphs).join("\n\n");
  deleteButton.hidden = !loadLocalPosts().some(({ slug }) => slug === post.slug);
}

function formToPost() {
  const title = fields.title.value.trim();
  const paragraphs = fields.content.value.split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean);
  return {
    slug: fields.slug.value || `${fields.date.value}-${slugify(title)}`,
    date: fields.date.value,
    title,
    category: fields.category.value.trim(),
    theme: fields.theme.value.trim(),
    cover: fields.cover.value.trim() || "assets/images/blog-learning.svg",
    summary: fields.summary.value.trim(),
    tags: fields.tags.value.split(",").map((tag) => tag.trim()).filter(Boolean),
    content: [{ heading: "学习记录", paragraphs }],
  };
}

const current = new URLSearchParams(location.search).get("id");
const existing = current && mergePosts(BLOG_POSTS, loadLocalPosts()).find(({ slug }) => slug === current);
if (existing) postToForm(existing);
else fields.date.value = new Date().toISOString().slice(0, 10);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const post = formToPost();
  const local = loadLocalPosts().filter(({ slug }) => slug !== post.slug);
  saveLocalPosts([post, ...local]);
  fields.slug.value = post.slug;
  deleteButton.hidden = false;
  status.textContent = "已保存到当前浏览器。返回 BLOG 即可查看。";
});

deleteButton.addEventListener("click", () => {
  const slug = fields.slug.value;
  saveLocalPosts(loadLocalPosts().filter((post) => post.slug !== slug));
  status.textContent = "记录已删除。";
  deleteButton.hidden = true;
});

void BLOG_STORAGE_KEY;
