import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { BLOG_POSTS, findPost, isArticlePage } from "../assets/js/blog-data.js";
import { searchPosts } from "../assets/js/blog-store.js";

const base = new URL("../", import.meta.url);
const read = (name, format = "utf8") => readFile(new URL(name, base), format);
const post = findPost(BLOG_POSTS, "pick-mastery-v1");
const html = await read(post.url);
const script = await read("assets/js/pick-mastery.js");
const media = "assets/pick-v1/";

test("Pick Mastery is searchable by project, hardware, technique and date", () => {
  assert.equal(post.url, "pick-mastery-v1.html");
  assert.ok(isArticlePage(post.url));
  for (const term of ["pick mastery v1", "CR5 P3", "2026-12-30", "M32 PPO", "蓝黄 相机"]) {
    assert.deepEqual(searchPosts(BLOG_POSTS, term).map(p => p.slug), [post.slug]);
  }
  assert.ok(html.includes('poster="' + post.cover + '"'));
  const anchors = [...html.matchAll(/<a href="#([\w-]+)"><span>\d\d<\/span>/g)].map(m => m[1]);
  assert.equal(anchors.length, 8);
  assert.equal(new Set(anchors).size, 8);
  assert.ok(anchors.every(id => html.includes('id="' + id + '"')));
  assert.ok(html.includes('href="#contents"'));
});

test("Only web media is referenced, with a direct link and a still for each simulation", async () => {
  const names = await readdir(new URL(media, base));
  assert.ok(names.length >= 3);
  for (const name of names) {
    assert.match(name, /^[a-z-]+\.(jpg|png|mp4)$/);
    assert.ok(html.includes(media + name), name);
  }
  for (const match of html.matchAll(/<img\b[^>]*>/g)) assert.match(match[0], /alt="[^"]+"/);
  const videos = [...html.matchAll(/<video\b[^>]*>/g)].map(m => m[0]);
  assert.equal(videos.length, 3);
  for (const tag of videos) {
    assert.match(tag, /controls muted playsinline preload="(none|metadata)"/);
    assert.doesNotMatch(tag, /autoplay/);
    const url = tag.match(/src="([^"]+)"/)[1];
    assert.ok(html.includes('href="' + url + '"'));
    assert.ok(tag.includes('poster="' + url.replace(".mp4", ".jpg") + '"'));
  }
  assert.doesNotMatch(html + script, /(?:[A-Z]:\\|file:\/\/|\.npz\b|\.zip\b|\.onnx\b|\.pt\b|\.stl\b|\.urdf\b|localhost|127\.0\.0\.1|ssh:\/\/)/i);
});

test("Video cue boundaries fall on frames of the published H.264 edits", async () => {
  const codes = [
    ["heart","heart",570,3],
    ["handoff","letter-r",1176,4],
    ["inserts","inserts",2616,18],
  ];
  for (const [id, file, frames, count] of codes) {
    const bytes = await read(media + file + ".mp4", null);
    const at = (box, offset) => bytes.readUInt32BE(bytes.indexOf(box) + offset);
    assert.ok(bytes.includes("avc1"));
    assert.ok(bytes.indexOf("moov") < bytes.indexOf("mdat"));
    assert.equal(at("stts", 8), 1);
    assert.equal(at("stts", 12), frames);
    assert.equal(at("stts", 16) * 1000 / at("mdhd", 16), 24);
    const starts = [...html.matchAll(/<button [^>]*data-seek="([\d.]+)"[^>]*aria-controls="([^"]+)"/g)]
      .filter(m => m[2] === id).map(m => Math.round(+m[1] * 1000));
    assert.equal(starts.length, count);
    for (const [i,t] of starts.entries()) {
      assert.equal(t % 24, 0);
      assert.ok(t >= 0 && t < frames * 24 && (!i || t > starts[i-1]));
    }
    if (id === "heart") assert.equal(starts.at(-1) + 24, 11544);
  }
});

test("The cut order distinguishes repeated letters and keeps full-board time separate", () => {
  const cues = [...html.matchAll(/data-seek="([\d.]+)" data-at="([0-9:.]+)" data-depth="([\d.]+)" aria-controls="inserts" aria-label="第 (\d+) 件，([黄蓝])色([^"]+)"/g)];
  assert.equal(cues.length, 18);
  assert.deepEqual(cues.map(m => +m[4]), Array.from({length:18}, (_,i) => i+1));
  assert.equal(cues.map(m => m[6]).join(" "), "大M A S O T Y E R O M T 身 能 B 大R 智 R 心");
  assert.deepEqual(cues.filter(m => m[5] === "蓝").map(m => +m[4]), [6,8,11]);
  assert.deepEqual(cues.at(-1).slice(1,4), ["59.016","03:58.776","8.566"]);
  assert.equal(Math.min(...cues.map(m => +m[3])), 7.835);
});

test("Original grades and post-hoc seating totals use the same ten boards", () => {
  const table = html.split('<table class="boards">')[1].split("</tbody>")[0].split("<tbody>")[1];
  const rows = [...table.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(row =>
    [...row[1].matchAll(/<t[dh][^>]*>([^<]+)<\/t[dh]>/g)].map(m => m[1]));
  assert.equal(rows.length, 10);
  for (const [index,[order,colors,gap,,grade,seated]] of rows.entries()) {
    assert.equal(+order, index+1);
    assert.equal(colors.split(" / ").reduce((sum,n) => sum + Number(n), 0), 18);
    assert.ok(+gap > 10);
    assert.equal(grade, index===5 ? "未通过" : "通过");
    assert.equal(seated, "18/18");
  }
  assert.equal(rows.reduce((n,r) => n + Number(r[1].split(" / ")[0]), 0), 68);
  assert.equal(rows.reduce((n,r) => n + Number(r[3]), 0), 22);
  assert.equal(Math.min(...rows.map(r => +r[2])), 10.038);
  for (const label of ["179 件", "9/10 板", "180/180 件", "10/10 板", "1.3634°", "0.0134°", "事后复核"]) assert.ok(html.includes(label),label);
});

test("Slider shows first-layer proportions, without any policy or experiment files", () => {
  const nodes = new Map();
  const get = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { style:{} });
    return nodes.get(selector);
  };
  const choices = [...html.matchAll(/data-mm="([\d.]+)"/g)].map(m => ({
    dataset:{mm:m[1]}, addEventListener(_,fn){ this.activate=fn; }, setAttribute(_,v){ this.pressed=v; },
  }));
  const slider = {
    value:"0.4482", get valueAsNumber(){return Number(this.value);},
    closest(){ return {querySelector:get,querySelectorAll:()=>choices}; },
    addEventListener(_, fn){this.paint=fn;}, setAttribute(_,v){ this.label=v; },
  };
  const document = {querySelector:selector=>selector==="#forecast"?slider:{},querySelectorAll:()=>[]};
  runInNewContext(script,{document,window:{addEventListener(){}}});
  for (const [i,share] of ["0%", "22%", "100%"].entries()) {
    choices[i].activate();
    assert.equal(choices.filter(b=>b.pressed==="true").length,1);
    assert.equal(get("#new-share").textContent,share);
  }
  for (const [radius,share] of [[0.417,"0%"],[0.4685,"50%"],[0.52,"100%"]]) {
    slider.value=radius;
    slider.paint();
    assert.equal(get("#new-share").textContent,share);
    assert.ok(slider.label.includes(share));
  }
});
