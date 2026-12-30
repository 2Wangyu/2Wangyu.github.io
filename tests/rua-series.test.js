import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { BLOG_POSTS, findPost, isArticlePage } from "../assets/js/blog-data.js";
import { searchPosts } from "../assets/js/blog-store.js";

const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");
const plain = html => html.replace(/<[^>]*>/g, "").replace(/\s+/g, "");
const project = findPost(BLOG_POSTS, "pick-mastery");
const hub = await read(project.url);
const [ppo, rua] = project.routes;
const [ppoIndex, index] = await Promise.all([read(ppo.url), read(rua.url)]);
const posts = [...index.matchAll(/<li id="part-(\d\d)"><a href="([^"]+)"/g)].map(m => m[2]);
const stories = await Promise.all(posts.map(read));

test("Pick Mastery has one searchable archive row and two linked series", async () => {
  assert.equal(BLOG_POSTS.filter(p => p.slug.startsWith("pick-mastery")).length, 1);
  assert.deepEqual([project.episodes, ppo.episodes, rua.episodes], [18, 10, 8]);
  assert.equal(project.episodes, ppo.episodes + rua.episodes);
  for (const [route, html] of [[ppo, ppoIndex], [rua, index]]) {
    assert.ok(hub.includes('href="' + route.url + '"'));
    assert.equal(route.episodes, [...html.matchAll(/id="part-\d\d"/g)].length);
    assert.ok(isArticlePage(route.url));
    assert.equal(findPost(BLOG_POSTS, route.slug).url, route.url);
    assert.ok(html.includes('href="pick-mastery.html"'));
    assert.ok(html.includes("<title>" + route.title + " · 余旺</title>"));
  }
  assert.ok(!isArticlePage("unknown.html"));
  for (const query of ["RUA 选件", "小 E 小 S", "FastRUA", "异步 退手", "PPO RUA", "试提 手型", "现场预检", "RUA 回执"]) {
    assert.deepEqual(searchPosts(BLOG_POSTS, query).map(p => p.slug), [project.slug], query);
  }
});

test("RUA articles link in order, back to each exact row and across routes", () => {
  assert.equal(posts.length, 8);
  assert.equal(new Set(posts).size, 8);
  for (const [i, story] of stories.entries()) {
    const number = String(i+1).padStart(2,"0");
    assert.ok(posts[i].startsWith("rua-" + number + "-"));
    assert.ok(story.includes('<link rel="canonical" href="https://2wangyu.github.io/' + posts[i] + '">'));
    const back = 'href="pick-mastery-rua.html#part-' + number + '"';
    assert.ok(story.includes(back + '>系列目录 ↗</a>'));
    assert.ok(story.includes(back + '>RUA 系列目录 ↗</a>'));
    assert.ok(story.includes('<a rel="prev" href="' + (posts[i-1] ?? rua.url + "#contents") + '"'));
    if (posts[i+1]) assert.ok(story.includes('<a rel="next" href="' + posts[i+1] + '"'));
    else assert.match(story, /<a href="pick-mastery\.html"><small>两条路线/);
    assert.ok(story.includes('href="' + posts[i] + '" aria-current="page"'));
    const sections = [...story.matchAll(/<section id="([^"]+)">/g)].map(m=>m[1]);
    assert.ok(sections.length>=3);
    for (const key of sections) assert.ok(story.includes('href="#' + key + '"'));
    assert.ok(story.includes('<a href="pick-mastery-'));
    assert.equal([...story.matchAll(/<h1>/g)].length, 1);
    assert.ok(story.includes("记录说明"));
    assert.ok(plain(story.split('class="prose"')[1].split('class="references"')[0]).length >= 600);
  }
});

test("RUA keeps the current directory row visible when returning on mobile", async () => {
  const css = await read("assets/css/pick-routes.css");
  assert.match(css, /\.directory li:target\s*\{[^}]*outline:/);
  const versions = [hub, index, ...stories].map(page => page.match(/pick-routes\.css\?v=([^"]+)/)?.[1]);
  assert.ok(versions.every(v => v && v === versions[0]));
  assert.ok(index.includes('id="contents"'));
});

test("Board diagram distinguishes the full set, the six candidates, and two older single-piece accounts", () => {
  for (const text of [hub, stories[0]]) {
    const cells = [...text.matchAll(/class="tile (\w+)" data-id="(\d\d)"[^>]*>.*?<b>(.)<\/b>/g)];
    assert.deepEqual(cells.map(m => Number(m[2])), Array.from({length:18}, (_, i) => i));
    assert.equal(cells.map(m=>m[3]).join(""), "MRMASTERYROBOT身心智能");
    for (const [scope,expected] of [["first",[0,1,14,15,16,17]],["legacy",[4,6]]]) {
      assert.deepEqual(cells.filter(m=>m[1]===scope).map(m=>Number(m[2])),expected);
    }
  }
});

test("Diagram controls switch both the highlighted group and the readable note", async () => {
  const script = await read("assets/js/pick-routes.js");
  const modes = ["all", "first", "legacy"];
  const notes = modes.map(note => ({dataset:{ note }}));
  const buttons = modes.map(mode => ({
    dataset:{ mode },
    addEventListener(event, action) { this[event] = action; },
    setAttribute(key, value) { this[key] = value; },
  }));
  const group = { hidden:true };
  const board = {
    dataset:{scope:"all"}, querySelector:()=>group,
    querySelectorAll: selector => selector.startsWith("button") ? buttons : notes
  };
  runInNewContext(script, { document:{ querySelectorAll: query => query === ".board" ? [board] : [] } });
  assert.equal(group.hidden, false);
  for (const i of [1,2,0]) {
    buttons[i].click();
    assert.equal(board.dataset.scope, modes[i]);
    assert.deepEqual(notes.map(n=>n.hidden), modes.map((_,k)=>k!==i));
    assert.deepEqual(buttons.map(b=>b["aria-pressed"]), modes.map((_,k)=>String(k===i)));
  }
});

test("Simulation, hardware history, check cases and time thresholds are distinct", () => {
  const h = plain(hub);
  assert.match(h, /P3联动模型.*同一批十板仿真复测.*10\/10板.*18件全部落稳.*2\/10板.*位姿和双相机严检/);
  assert.match(h, /v1\.1\.0算法适配层已完成，真机尚未部署/);
  assert.match(h, /旧版零件.*小E一次入槽.*小S一次入槽/);
  assert.match(plain(stories[2]), /06号小E.*04号小S.*小E的抓法取自第三次试提，小S取自第一次试提.*实测高度相差约1毫米/);
  assert.match(plain(stories[2]), /原片.*没法逐帧重判.*这套新手型还缺实测/);
  assert.match(plain(stories[5]), /没有直接发机械臂动作的工具/);
  assert.match(plain(stories[6]), /一个执行线程/);
  assert.match(plain(stories[7]), /三次不同的曝光.*0\.4秒.*180秒.*统计界线.*不足以给出整板真机成功率或平均耗时/);
  for (const entry of [hub, index, ...stories]) {
    assert.doesNotMatch(plain(entry), /[?？]|为什么|怎么|如何|是不是|到底能|吗[。，]/);
    assert.doesNotMatch(entry, /<iframe\b|assets\/pick-v1\/[^"' ]+\.mp4|\.jsonl|\.npz|\.zip|\.py\b|github\.com|(?:[A-Z]:\\)|\/outputs\//i);
  }
});

test("RUA directory, chapter headings, social previews and all eight navigation lists agree", () => {
  const rows = [...index.matchAll(/<h3>([^<]+)<\/h3><p>([^<]+)<\/p>/g)];
  assert.equal(rows.length, stories.length);
  for (const [i, [, title, synopsis]] of rows.entries()) {
    const number = String(i+1).padStart(2, "0");
    const story = stories[i];
    assert.ok(story.includes("<h1>" + title + "<span>"), title);
    assert.ok(story.includes("<title>RUA " + number + " · " + title + " · 余旺</title>"));
    for (const attr of ['name="description"', 'property="og:description"']) {
      assert.ok(story.includes(attr + ' content="' + synopsis + '"'), title);
    }
    for (const other of stories) assert.ok(other.includes("<span>" + number + "</span>" + title + "</a>"), title);
  }
});

test("RUA field timings stop at precheck and link to the relevant paragraph", () => {
  const target = posts[6] + "#field-time";
  const fieldTime = stories[6].match(/<p id="field-time">(.+?)<\/p>/)?.[1];
  assert.ok(fieldTime);
  assert.match(plain(fieldTime), /三轮现场预检.*6\.98–7\.81秒.*不含首次连接、人工选点和真机抓取/);
  for (const page of [hub, index, stories[2], stories[7]]) {
    assert.ok(page.includes('href="' + target + '"'));
  }
  for (const page of [hub, index, stories[6]]) assert.ok(plain(page).includes("6.98–7.81秒"));
  assert.ok(stories[6].includes('href="' + posts[2] + '#new"'));
  assert.ok(stories[7].includes('href="' + posts[2] + '#old"'));
  assert.match(plain(stories[7]), /没有证据把这两次成功归到后来的Codex自主选件流程/);
  assert.match(plain(stories[5]), /模拟回答.*抓法.*真机复测.*模拟视觉模块/);
  assert.match(plain(stories[6]), /试算几何条件.*开始运动.*Codex预选.*模拟执行器/);
});

test("The mock clock shows the durations in order, including the gap", async () => {
  const chart = stories[7].match(/<figure class="attempt-clock">([\s\S]+?)<\/figure>/)?.[1];
  assert.ok(chart);
  const seconds = [...chart.matchAll(/<b>(\d+) 秒<\/b>/g)].map(m => Number(m[1]));
  assert.deepEqual(seconds, [50, 220, 31]);
  assert.ok(chart.includes("共 " + seconds.reduce((a, b) => a+b) + " 秒"));
  const segments = chart.match(/class="clock-strip" aria-hidden="true">(.+?)<\/div>/)?.[1];
  assert.equal(segments, "<span></span>".repeat(seconds.length));
  const css = await read("assets/css/pick-routes.css");
  assert.ok(css.includes("grid-template-columns:" + seconds.map(s => s + "fr").join(" ")));
});

test("RUA offline examples keep measurement, recovery and per-piece accounting separate", () => {
  const [board, vision, , lift, fit, , , end] = stories.map(plain);
  assert.match(board, /离线用例.*07、09、10、12.*6是可以挑选的件数/);
  assert.match(vision, /179\.9°、−180°、−179\.9°.*0\.2°/);
  assert.match(lift, /离线测试.*未确认.*2个像素.*4个像素/);
  assert.match(fit, /合成图.*18°.*21°.*小于0\.4毫米的测试要求.*旁边那块料.*14个像素/);
  assert.match(end, /离线用例.*17号“能”.*待复核.*补拍三帧/);
  assert.match(end, /模拟时钟.*50秒.*220秒.*31秒.*81秒.*301秒.*120秒、180秒、300秒/);
  assert.match(end, /2026年12月28日.*旧版小E和小S各有一次真机入槽记录.*6件.*候选清单.*模拟设备.*没在这个版本里找到同一块板连续装完18件的真机记录/);
  assert.doesNotMatch(end, /[1-6]\/6|18\/18|2\/2/);
});
