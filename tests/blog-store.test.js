import test from "node:test";
import assert from "node:assert/strict";
import { mergePosts, searchPosts } from "../assets/js/blog-store.js";

test("mergePosts puts local posts first and removes duplicate slugs", () => {
  const builtIn = [{ slug: "one", date: "2026-09-20", title: "旧标题" }];
  const local = [{ slug: "one", date: "2026-09-21", title: "新标题" }, { slug: "two", date: "2026-09-19", title: "第二篇" }];

  assert.deepEqual(mergePosts(builtIn, local).map(({ slug }) => slug), ["one", "two"]);
  assert.equal(mergePosts(builtIn, local)[0].title, "新标题");
});

test("mergePosts removes the retired placeholder learning record", () => {
  const posts = mergePosts(
    [{ slug: "real", date: "2026-09-22", title: "真实文章" }],
    [{ slug: "learning-log-start", date: "2026-09-21", title: "占位文章" }],
  );

  assert.deepEqual(posts.map(({ slug }) => slug), ["real"]);
});

test("searchPosts performs case-insensitive fuzzy matching across post fields", () => {
  const posts = [
    { slug: "a", title: "Transformer 注意力", category: "算法", summary: "模型学习", tags: ["深度学习"], content: [] },
    { slug: "b", title: "读书笔记", category: "阅读", summary: "整理输入", tags: ["方法"], content: [] },
  ];

  assert.equal(searchPosts(posts, "TRANS").map(({ slug }) => slug).join(), "a");
  assert.equal(searchPosts(posts, "深度").map(({ slug }) => slug).join(), "a");
  assert.equal(searchPosts(posts, "不存在").length, 0);
});
