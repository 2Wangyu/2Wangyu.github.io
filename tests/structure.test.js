import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("home page contains the entrance and portfolio landmarks", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  for (const token of [
    "id=\"intro\"",
    "id=\"enter-site\"",
    "id=\"site-shell\"",
    "id=\"projects-grid\"",
  ]) {
    assert.match(html, new RegExp(token));
  }

  assert.match(html, /余旺/);
  assert.match(html, /prefers-reduced-motion/);
});

test("home page exposes the learning log entry point", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /href="#blog"[^>]*>\s*BLOG\s*</);
  assert.match(html, /id="blog"/);
  assert.match(html, /id="latest-blog"/);
});

test("learning log pages use the local blog data module", async () => {
  const [listPage, detailPage, script] = await Promise.all([
    readFile(new URL("../blog.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-post.html", import.meta.url), "utf8"),
    readFile(new URL("../assets/js/blog.js", import.meta.url), "utf8"),
  ]);

  assert.match(listPage, /id="blog-list"/);
  assert.match(detailPage, /id="blog-post"/);
  assert.match(script, /blog-data\.js/);
});

test("blog includes local editor and fuzzy search controls", async () => {
  const [listPage, editorPage] = await Promise.all([
    readFile(new URL("../blog.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-editor.html", import.meta.url), "utf8"),
  ]);

  assert.match(listPage, /id="blog-search"/);
  assert.match(listPage, /blog-editor\.html/);
  assert.match(editorPage, /id="blog-editor-form"/);
  assert.match(editorPage, /localStorage/);
});

test("blog page exposes the interview-ready workspace landmarks", async () => {
  const html = await readFile(new URL("../blog.html", import.meta.url), "utf8");

  for (const token of ["id=\"blog-sidebar\"", "id=\"blog-feed\"", "id=\"blog-archive\"", "id=\"blog-tags\""]) {
    assert.match(html, new RegExp(token));
  }
  assert.match(html, /ALL POSTS/);
  assert.match(html, /ARCHIVE/);
  assert.match(html, /TAGS/);
  assert.match(html, /WRITE/);
});

test("home page uses only local assets", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /https?:\/\//);
});

test("home page leaves the public tool module empty", async () => {
  const [html, app] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../assets/js/app.js", import.meta.url), "utf8"),
  ]);
  assert.match(html, /<section[^>]+id="tools"/);
  assert.doesNotMatch(html, /id="tools-grid"|href="tools\.html"|进入工具中心/);
  assert.match(app, /project\.html\?id=/);
  assert.doesNotMatch(app, /renderTools|toolsGrid|tools\.html#/);
  assert.doesNotMatch(app, /innerHTML\s*=/);
});

test("the third home module renders the supplied resume as webpage content", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /href="#resume"[^>]*>\s*简历\s*</);
  assert.match(html, /<section[^>]+id="resume"/);

  for (const content of [
    "求职意向：算法工程师",
    "13584149536",
    "2974185442@qq.com",
    "北京交通大学 211（已保研）",
    "10/188（5.3%）",
    "Sia-RSNet",
    "DTSAT-DRQN",
    "中国科学院软件研究所",
    "mAP@0.5上达到了70%以上",
  ]) {
    assert.match(html, new RegExp(content.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }

  assert.doesNotMatch(html, /<embed[^>]+\.pdf|<iframe[^>]+\.pdf|href="[^"]+\.pdf"/i);
});

test("the offset hero artwork is clipped within the hero section", async () => {
  const css = await readFile(new URL("../assets/css/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.hero\s*\{[^}]*overflow:\s*clip/s);
});
