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
  assert.match(await readFile(new URL("../assets/css/portfolio.css", import.meta.url), "utf8"), /prefers-reduced-motion/);
});

test("home page exposes the learning log entry point", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /href="#blog"[^>]*>\s*BLOG\s*</);
  assert.match(html, /href="blog\.html"[^>]*>\s*浏览 BLOG\s*</);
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
  assert.doesNotMatch(listPage, /blog-editor\.html/);
  assert.match(editorPage, /id="blog-editor-form"/);
  assert.match(editorPage, /localStorage/);
});

test("blog index keeps filters without the old sidebar and uses the portfolio header", async () => {
  const html = await readFile(new URL("../blog.html", import.meta.url), "utf8");
  for (const id of ["blog-feed","blog-search","blog-tags","blog-archive","reset-posts"]) assert.ok(html.includes('id="' + id + '"'));
  assert.doesNotMatch(html,/blog-sidebar|blog-editor\.html/);
  for (const file of ["index","blog","blog-post","libero","libero-sol","libero-retry","libero-astra","libero-video"]) {
    const page = await readFile(new URL("../" + file + ".html", import.meta.url), "utf8");
    assert.ok(page.includes("portfolio.css") && page.includes('class="bar"'),file);
    assert.ok(!page.includes('assets/css/styles.css'), file);
  }
});

test("blog cards reserve a responsive cover frame instead of using raw image dimensions", async () => {
  const [script, css] = await Promise.all([
    readFile(new URL("../assets/js/blog.js", import.meta.url), "utf8"),
    readFile(new URL("../assets/css/journal.css", import.meta.url), "utf8"),
  ]);

  assert.match(script, /blog-card__media/);
  assert.match(css, /\.blog-card__media[\s\S]*aspect-ratio/);
  assert.match(css, /\.blog-card__cover[\s\S]*object-fit:\s*cover/);
});

test("home page uses only local assets", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  // Sharing metadata must be absolute. Only the public homepage and its own
  // video poster may be absolute URLs. The page itself stays portable.
  const absolute = [...html.matchAll(/https?:\/\/[^"'\s]+/g)].map(m => m[0]);
  assert.deepEqual(absolute, ["https://2wangyu.github.io/", "https://2wangyu.github.io/assets/soda/39.jpg"]);
  assert.doesNotMatch(html, /(?:href|src|poster)="(?:https?:)?\/\//);
  const poster = html.match(/<video\b[^>]*poster="([^"]+)"/)[1];
  assert.ok(html.includes('property="og:image" content="https://2wangyu.github.io/' + poster + '"'));
});

test("home features research links without an empty tool placeholder", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  for (const id of ["sia", "dtsat"]) {
    assert.ok(html.includes('href="#' + id + '"'));
    assert.ok(html.includes('id="' + id + '"'));
  }
  assert.doesNotMatch(html, /resume-internship|中科院软件所|中国科学院软件研究所|待补充|id="tools"|id="ambient-canvas"/);
  assert.match(html, /href="#resume">查看简历/);
  const app = await readFile(new URL("../assets/js/app.js", import.meta.url), "utf8");
  assert.match(app, /window\.print/);
  assert.doesNotMatch(app, /innerHTML\s*=/);
});

test("the resume module renders the supplied resume as webpage content", async () => {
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
  ]) {
    assert.match(html, new RegExp(content.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }

  // The full CV must remain readable in HTML. Its only PDF link is an optional download.
  assert.doesNotMatch(html, /<(?:embed|iframe|object)\b[^>]*\.pdf/i);
  const downloads = [...html.matchAll(/<a\b[^>]*href="[^"]+\.pdf(?:[?#][^"]*)?"[^>]*>/gi)];
  assert.equal(downloads.length, 1);
  assert.match(downloads[0][0], /\bdownload="/);
  assert.match(html, /class="resume-sheet"[\s\S]*id="resume-education"[\s\S]*id="resume-summary"[\s\S]*id="resume-projects"/);
});

test("the portrait artwork is clipped within the hero section", async () => {
  const css = await readFile(new URL("../assets/css/portfolio.css", import.meta.url), "utf8");
  assert.match(css, /\.hero\s*\{[^}]*overflow:\s*clip/s);
});
