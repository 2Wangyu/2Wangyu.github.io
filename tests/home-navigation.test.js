import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pinnedAnchor, visibleSection } from "../assets/js/app.js";
import { BLOG_POSTS } from "../assets/js/blog-data.js";

const file = path => readFile(new URL("../" + path, import.meta.url));
const html = (await file("index.html")).toString().replaceAll("\r\n", "\n");
const group = name => html.split('class="' + name + '"')[1].split("</section>")[0];
const destinations = text => [...text.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(([,href]) => href);
const robots = destinations(group("robot-projects")).filter(href => !href.startsWith("#"));
const research = destinations(group("research-projects"));
const site = "https://2wangyu.github.io/";

test("all article headers return to the same work, CV and contact sections", async () => {
  const pages = await readdir(new URL("../", import.meta.url));
  for (const page of pages.filter(p => p.endsWith(".html") && p !== "index.html")) {
    const nav = (await file(page)).toString().match(/<nav aria-label="主要导航">([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav, page);
    assert.ok(nav.includes('href="index.html#work">项目</a>'), page);
    assert.deepEqual(destinations(nav), ["index.html#work", "index.html#resume", "blog.html", "index.html#contact"], page);
  }
});

test("each of the five robotics projects has a real article and a matching link from the CV", async () => {
  const expected = ["soda-real", "libero", "hand-sim2real", "soda-pi05", "jaka"];
  assert.deepEqual(robots, expected.map(slug => BLOG_POSTS.find(p => p.slug === slug).url));
  assert.deepEqual(destinations(group("case-notes")), robots);
  for (const url of robots) {
    const article = (await file(url)).toString();
    assert.match(article, /<h1\b/);
    assert.ok(article.includes('href="index.html#work"'), url);
  }
});

test("both academic cards have distinct anchors and their own return links", () => {
  assert.deepEqual(research, ["#sia", "#dtsat"]);
  for (const href of research) {
    assert.ok(html.includes('id="' + href.slice(1) + '-project" href="' + href + '"'));
    const entry = html.split('id="' + href.slice(1) + '"')[1].split("</article>")[0];
    assert.deepEqual(destinations(entry), [href + "-project"]);
    assert.ok(entry.includes(href === "#sia" ? "Sia-RSNet" : "DTSAT-DRQN"));
  }
});

test("the home demonstration is opt-in, has a keyboard control and points to the six-note directory", async () => {
  const demo = group("demo");
  const video = demo.match(/<video\b[^>]*>/)[0];
  assert.match(video, /controls playsinline muted preload="none"/);
  assert.doesNotMatch(video, /autoplay/);
  assert.match(demo, /<button[^>]+aria-controls="demo-film"/);
  assert.ok(demo.includes('href="soda-real.html#series"'));
  const series = (await file("soda-real.html")).toString();
  assert.equal(series.match(/class="episode"/g).length, 6);
  for (const field of ["poster","src"]) {
    const url = video.match(new RegExp(field + '="([^"]+)"'))[1];
    assert.ok(series.includes(url));
    assert.ok((await file(url)).length > 1000);
  }
});

test("the active section follows a click even when blog and contact have identical scroll positions", () => {
  const sections = (tops) => ["work", "resume", "blog", "contact"].map((id, i) => ({ id, top: tops[i] }));
  const tall = sections([-1780, -870, 295, 814]);
  assert.equal(visibleSection(tall, 75, true, "#blog"), 2);
  assert.equal(visibleSection(tall, 75, true, "#contact"), 3);
  assert.equal(visibleSection(sections([-3000,-1545,-201,494]), 61, true, "#blog"), 3);
  assert.equal(visibleSection(sections([-900,-550,73,804]), 61, false, "#resume"), 2);
  assert.equal(visibleSection(sections([100,825,2200,2700]), 61, false, ""), -1);
});

test("on rotation a selected heading stays at the top without pulling a reader back up", () => {
  assert.ok(pinnedAnchor(73, 61, false));
  assert.ok(pinnedAnchor(89, 61, false));
  assert.ok(pinnedAnchor(570, 61, true));
  assert.equal(pinnedAnchor(-200, 61, false), false);
  assert.equal(pinnedAnchor(-300, 75, true), false);
  assert.equal(pinnedAnchor(390, 61, false), false);
});

test("the public A4 download is one page with the current HTML content, portrait and all seven project links", async () => {
  const href = html.match(/<a class="download" href="([^"]+)"/)[1];
  const cv = (await file(href)).toString("latin1");
  assert.ok(cv.startsWith("%PDF-"));
  assert.equal(cv.match(/\/Type \/Page\b/g)?.length, 1);
  assert.match(cv, /\/MediaBox \[ 0 0 595\.27\d+ 841\.88\d+ \]/);
  const raw = html.split('<div class="resume-sheet">')[1].split('<section id="blog"')[0].trim();
  const digest = createHash("sha256").update(raw).update(await file("assets/images/resume-photo.jpg")).digest("hex");
  assert.ok(cv.includes("/Subject (CV " + digest + ")"), "Run python scripts/build_resume.py after editing the CV");
  const uris = [...cv.matchAll(/\/URI \(([^)]+)\)/g)].map(m => m[1]);
  assert.deepEqual(uris, destinations(raw).filter(href => /^(tel:|mailto:)/.test(href))
    .concat([...research, ...robots, "index.html#work"].map(url => new URL(url, site).href)));
});
