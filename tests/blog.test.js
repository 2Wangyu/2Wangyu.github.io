import test from "node:test";
import assert from "node:assert/strict";
import { BLOG_POSTS, findPost } from "../assets/js/blog-data.js";

test("learning log posts have complete fields and newest post comes first", () => {
  assert.equal(findPost(BLOG_POSTS, "libero")?.url, "libero.html");
  assert.deepEqual(
    BLOG_POSTS.map(({ date }) => date),
    [...BLOG_POSTS].map(({ date }) => date).sort().reverse(),
  );

  for (const post of BLOG_POSTS) {
    for (const key of ["slug", "date", "title", "category", "summary", "content"]) {
      assert.ok(post[key], `${post.slug || "post"}.${key} is required`);
    }
    assert.ok(post.cover, `${post.slug || "post"}.cover is required`);
    assert.ok(post.theme, `${post.slug || "post"}.theme is required`);
    assert.ok(Array.isArray(post.tags) && post.tags.length >= 1);
    assert.ok(Array.isArray(post.content) && post.content.length >= 1);
  }
});

test("the Codex article keeps a direct link to the published Juejin original", async () => {
  const post = findPost(BLOG_POSTS, "juejin-codex-claude-open-source");
  assert.equal(post?.url, "codex-claude.html");
  assert.equal(post.sourceUrl, "https://juejin.cn/post/7687865854437474354");
  const {readFile} = await import("node:fs/promises");
  const page = await readFile(new URL("../" + post.url, import.meta.url), "utf8");
  assert.ok(page.includes('href="' + post.sourceUrl + '"'));
  assert.ok(page.includes("<title>" + post.title + " · 余旺</title>"));
  assert.match(post?.title ?? "", /Codex \/ Claude/);
});

test("findPost resolves a valid slug and rejects an unknown slug", () => {
  assert.equal(findPost(BLOG_POSTS, BLOG_POSTS[0].slug)?.title, BLOG_POSTS[0].title);
  assert.equal(findPost(BLOG_POSTS, "unknown"), null);
});

test("archive months select the seven dated articles independently", async () => {
  const { searchPosts } = await import("../assets/js/blog-store.js");
  assert.deepEqual(searchPosts(BLOG_POSTS, "2026-12").map(p => p.url), ["pick-mastery-v1.html", "hand-sim2real.html", "libero.html", "soda-real.html"]);
  assert.deepEqual(searchPosts(BLOG_POSTS, "URDF Sim2Real").map(p => p.url), ["hand-sim2real.html"]);
  assert.deepEqual(searchPosts(BLOG_POSTS, "2026-10-08").map(p => p.url), ["jaka.html"]);
  assert.equal(searchPosts(BLOG_POSTS, "2026-09")[0]?.slug, "juejin-codex-claude-open-source");
});

test("LIBERO is an HTML blog post with a cover and 24 case records", async () => {
  const { readFile } = await import("node:fs/promises");
  const post = findPost(BLOG_POSTS, "libero");
  const html = await readFile(new URL("../" + post.url, import.meta.url), "utf8");
  assert.ok((await readFile(new URL("../" + post.cover, import.meta.url))).length);
  assert.equal(html.split('<details id="cases">')[1].split("</details>")[0].match(/<p>libero_[a-z0-9]+-[0-9]+/g).length, 24);
  assert.match(html, /href="blog.html"/);
});
