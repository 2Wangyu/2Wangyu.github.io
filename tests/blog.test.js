import test from "node:test";
import assert from "node:assert/strict";
import { BLOG_POSTS, findPost } from "../assets/js/blog-data.js";

test("learning log posts have complete fields and newest post comes first", () => {
  assert.ok(BLOG_POSTS.length >= 1);
  assert.deepEqual(
    BLOG_POSTS.map(({ date }) => date),
    [...BLOG_POSTS].map(({ date }) => date).sort().reverse(),
  );

  for (const post of BLOG_POSTS) {
    for (const key of ["slug", "date", "title", "category", "summary", "content"]) {
      assert.ok(post[key], `${post.slug || "post"}.${key} is required`);
    }
    assert.ok(Array.isArray(post.tags) && post.tags.length >= 1);
    assert.ok(Array.isArray(post.content) && post.content.length >= 1);
  }
});

test("findPost resolves a valid slug and rejects an unknown slug", () => {
  assert.equal(findPost(BLOG_POSTS, BLOG_POSTS[0].slug)?.title, BLOG_POSTS[0].title);
  assert.equal(findPost(BLOG_POSTS, "unknown"), null);
});

