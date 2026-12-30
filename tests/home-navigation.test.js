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
const robots = destinations(group("robot-projects")).filter(href => !href.includes("#"));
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

test("six robotics articles are reachable from work and from the matching résumé rows", async () => {
  const posts = BLOG_POSTS.filter(p => ["机器人","具身智能"].includes(p.category));
  assert.equal(robots.length, 6);
  assert.deepEqual([...robots].sort(), posts.map(post => post.url).sort());
  assert.deepEqual(destinations(group("case-notes")), robots);
  const cards = [...group("robot-projects").matchAll(/<article class="project-row"[\s\S]*?<\/article>/g)];
  assert.equal(cards.length, robots.length);
  for (const [i,[card]] of cards.entries()) {
    const post = posts.find(p => p.url === robots[i]);
    const article = (await file(post.url)).toString();
    assert.match(article, /<h1\b/);
    assert.ok(article.includes('href="index.html#work"'), post.url);
    const [story,...details] = destinations(card);
    assert.equal(story, post.url);
    assert.ok(details.length, post.title);
    for (const detail of details) {
      const [page,id] = detail.split("#");
      assert.ok(id && (page === post.url || article.includes('href="' + page + '"')), detail);
      assert.ok((await file(page)).toString().includes('id="' + id + '"'), detail);
    }
    if (post.episodes) assert.ok(card.includes(post.episodes + " 篇"), post.title);
  }
});

const plain = content => content.replace(/<[^>]*>/g, "").replace(/\s+/g, "");
const cvRows = new Map([...group("case-notes").matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)]
  .map(([,url,body]) => [url,plain(body)]));
const csv = async name => (await file("assets/soda/" + name + ".csv")).toString()
  .trim().split(/\r?\n/).slice(1).map(line => line.split(","));

test("PPO distinguishes the first simulation, P3 re-test and pending deployment", async () => {
  const article = (await file("pick-mastery-09-dynamics.html")).toString();
  const table = plain(article.match(/<table class="standards">([\s\S]*?)<\/table>/)[1]);
  const cv = cvRows.get("pick-mastery.html");
  assert.match(table, /按落稳计整板10\/10板10\/10板/);
  assert.match(table, /按旧严检计整板9\/10板2\/10板/);
  const finalRows = article.split('<table class="board-audit">')[1].split("</table>")[0];
  const results = [...finalRows.matchAll(/<th scope="row">(\d+)<\/th>.*?<td>([^<]*)<\/td><td>([^<]*)<\/td><td>(.*?)<\/td>/g)];
  assert.equal(results.length, 10);
  assert.deepEqual(results.filter(m => m[4] === "全部通过").map(m => m[1]), ["5","8"]);
  const flagged = results.filter(m => m[4] !== "全部通过");
  const misses = flagged.flatMap(m => m[4].split("<br>"));
  assert.ok(cv.includes(flagged.length + "板共" + misses.length + "件腕部终检超差"));
  const card = html.split('id="ppo-project"')[1].split("</article>")[0];
  assert.deepEqual(destinations(card), [
    "pick-mastery.html", "pick-mastery-v1.html#contents", "pick-mastery-rua.html#contents"
  ]);
  assert.match(cv, /初始间距大于10mm.*V1仿真首测9\/10板通过严检/);
  assert.match(cv, /P3联动模型按原布局仿真复测。每板18件/);
  assert.match(plain(article), /腕部终检179\/180件171\/180件/);
  assert.match(cv, /九通道映射与腕部补偿/);
  const summary = BLOG_POSTS.find(post => post.slug === "pick-mastery").summary;
  for (const area of [cv, plain(card), plain(summary)]) {
    assert.match(area, /P3.*仿真复测.*10\/10板[^。]*落稳/);
    assert.match(area, /2\/10板[^。]*通过/);
    assert.match(area, /位姿.*双相机/);
    assert.match(area, /PPO.*v1\.1\.0算法适配层已完成，真机尚未部署/);
    assert.match(area, /RUA.*Codex.*旧版小E、小S各有一次真机入槽记录/);
    assert.match(area, /RUA.*新版暂无整板真机验收记录/);
  }
});

test("real bottle handovers and simulated π0.5 lifts use different records", async () => {
  const runs = await csv("stage-counts");
  const reasons = await csv("p7-breakdown");
  const total = runs.reduce((s,[,,count]) => s + Number(count),0);
  const failures = runs.find(([step,run]) => step === "succeeded" && run === "failed")[2];
  const table = reasons.find(([name]) => name === "放到桌面")[1];
  const cv = cvRows.get("soda-real.html");
  assert.ok(cv.includes(total + "条调试记录"));
  const opened = runs.filter(([step]) => step === "succeeded").reduce((s,[,,count]) => s + Number(count), 0);
  assert.ok(cv.includes(opened + "次通过开盖检查。后续失败" + failures + "次，" + table + "次卡在放回桌面"));
  const scenes = (await csv("pickup_joint42")).filter(([split]) => split === "validation");
  const sim = cvRows.get("soda-pi05.html");
  for (const column of [2,3]) {
    const count = scenes.filter(row => row[column] === "1").length;
    assert.ok(sim.includes(count + "/" + scenes.length));
  }
  assert.match(sim, /480条.*微调.*单种子/);
  assert.ok(html.includes('src="assets/soda/lift_bottle.png"'));
});

test("the Sol first pass stays separate from the 40 reviewed episodes", async () => {
  const sol = plain((await file("libero-sol.html")).toString());
  const gallery = (await file("libero-video.html")).toString();
  const verdicts = [...gallery.matchAll(/data-verdict="([^"]+)"/g)].map(m=>m[1]);
  const official = verdicts.filter(v=>v!=="官方未通过").length;
  const both = verdicts.filter(v=>v==="两项均通过").length;
  const cv = cvRows.get("libero.html");
  assert.ok(cv.includes(sol.match(/(\d+\/\d+)官方成功/)[1]));
  assert.ok(cv.includes(verdicts.length + "项，" + official + "项通过官方判定"));
  assert.ok(cv.includes(both + "项也通过过程审查"));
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
  const cue = demo.match(/<button class="demo-cue"[^>]*data-start="(\d+)"[^>]*hidden/)[1];
  assert.equal(cue, "52");
  assert.ok(series.includes('data-at="' + cue + '"'));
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

test("the public A4 download is one page with the current HTML content, portrait and all eight project links", async () => {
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
    .concat([...robots, ...research, "index.html#work"].map(url => new URL(url, site).href)));
});
