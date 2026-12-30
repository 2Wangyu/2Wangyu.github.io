import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { BLOG_POSTS, findPost, isArticlePage } from "../assets/js/blog-data.js";
import { searchPosts } from "../assets/js/blog-store.js";

const base = new URL("../", import.meta.url);
const read = (name, format = "utf8") => readFile(new URL(name, base), format);
const project = findPost(BLOG_POSTS, "pick-mastery");
const post = findPost(BLOG_POSTS, "pick-mastery-v1");
const home = await read(post.url);
const pages = [...home.matchAll(/<li id="part-(\d\d)"><a href="([^"]+)"/g)].map(m => m[2]);
const stories = await Promise.all(pages.map(p => read(p)));
const html = [home, ...stories].join("\n");
const script = await read("assets/js/pick-mastery.js");
const media = "assets/pick-v1/";

test("Pick Mastery is searchable by project, hardware, technique and date", () => {
  assert.equal(post.url, "pick-mastery-v1.html");
  assert.ok(isArticlePage(post.url));
  for (const term of ["pick mastery v1", "CR5 P3", "2026-12-30", "M32 PPO", "蓝黄 相机", "PPO Sim-to-Real", "PPO 真机适配", "v1.1.0 适配层", "角度取整 控制时序", "P3 指腹间距", "腕部补偿 30 ms"]) {
    assert.deepEqual(searchPosts(BLOG_POSTS, term).map(p => p.slug), [project.slug]);
  }
  assert.ok(project.routes.includes(post));
  assert.ok(html.includes('poster="' + project.cover + '"'));
  assert.match(home, /已写 10 篇/);
  assert.equal(post.episodes, pages.length);
  assert.ok(home.includes('href="'+pages.at(-1)+'">最新 · 第 10 篇'));
  assert.match(home, /v1\.1\.0 算法适配层已完成，真机尚未部署/);
  assert.match(stories.at(-1), /待更新 · 真机部署/);
  assert.doesNotMatch([project.title,project.summary,post.title,html.replace(/<[^>]*>/g,"")].join(" "), /[?？]|为什么|怎么|如何|吗[，。]|到底能/);
});

test("Series has ten complete articles with working outlines and adjacent links", () => {
  assert.equal(pages.length, 10);
  assert.equal(new Set(pages).size, pages.length);
  for (const [i, page] of stories.entries()) {
    const ordinal = String(i+1).padStart(2, "0");
    assert.ok(pages[i].startsWith("pick-mastery-"+ordinal+"-"));
    assert.ok(page.includes('href="https://2wangyu.github.io/'+pages[i]+'"'));
    assert.ok(page.includes("<title>PPO Sim-to-Real "+ordinal+" · "));
    assert.equal(page.match(/<h1>/g).length,1);
    assert.ok(page.match(/<p>/g).length>=8);
    const anchors = [...page.matchAll(/<a href="#([\w-]+)"><span>\d\d<\/span>/g)].map(m => m[1]);
    assert.ok(anchors.length>=3 && new Set(anchors).size===anchors.length);
    assert.ok(anchors.every(id => page.includes('<section id="' + id + '"')));
    assert.ok(page.includes('href="#contents"'));
    assert.ok(page.includes('href="pick-mastery.html">← 项目总览</a>'));
    assert.ok(page.includes('href="'+post.url+'#part-'+ordinal+'"'));
    assert.ok(page.includes('<a rel="prev" href="'+(pages[i-1] || post.url+"#contents")+'"'));
    if (i + 1 < pages.length) assert.ok(page.includes('<a rel="next" href="'+pages[i+1]+'"'));
    else assert.doesNotMatch(page, /rel="next"/);
    assert.ok(page.includes("本篇记录"));
  }
});

test("Original article bookmarks lead to the relevant section, without arbitrary redirects", () => {
  const links = [...home.matchAll(/<a id="([\w-]+)" href="([^"#]+)#\1">/g)].map(
    ([, id, page]) => ({id, href:page+"#"+id}));
  for (const name of ["replay","vision","regrasp","release","training","correction","boards","pieces","piece-note","verdict","heart","handoff","inserts","forecast"]) {
    const link = links.find(item => item.id === name);
    assert.ok(link, name);
    assert.ok(stories[pages.indexOf(link.href.split("#")[0])].includes('id="'+name+'"'));
  }
  const opened = [];
  const location = {hash:"#pieces",replace: href=>opened.push(href)};
  let follow;
  runInNewContext(script,{
    document:{querySelectorAll:q=>q===".legacy a[id]"?links:[],querySelector:q=>q==="#forecast"?links.find(a=>a.id==="forecast"):null},
    window:{location,addEventListener:(evt,fn)=>{ if (evt==="hashchange") follow=fn; }},
  });
  location.hash = "#piece-note"; follow();
  location.hash = "#verdict"; follow();
  location.hash = "#https://example.invalid"; follow();
  location.hash = "#contents"; follow();
  assert.deepEqual(opened,[pages[5]+"#pieces",pages[5]+"#piece-note",pages[6]+"#verdict"]);
});

test("Only web media is referenced, with a direct link and a still for each simulation", async () => {
  const names = await readdir(new URL(media, base));
  assert.ok(names.length >= 3);
  for (const name of names) {
    assert.match(name, /^[a-z-]+\.(jpg|png|mp4)$/);
    assert.ok(html.includes(media + name), name);
  }
  for (const match of html.matchAll(/<img\b[^>]*>/g)) assert.match(match[0], /alt="[^"]*"/);
  for (const page of stories) for (const match of page.matchAll(/<img\b[^>]*>/g)) assert.match(match[0], /alt="[^"]+"/);
  const videos = [...html.matchAll(/<video\b[^>]*>/g)].map(m => m[0]);
  assert.equal(videos.length, 7);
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
    ["preview","overview",825,4,24],
    ["lift","lift",142,3,40],
    ["before-order","blocked",260,3,48],
    ["after-order","ordered",465,4,48],
    ["heart","heart",570,3],
    ["handoff","letter-r",1176,4],
    ["inserts","inserts",2616,18],
  ];
  for (const [id, file, frames, count, step = 24] of codes) {
    const bytes = await read(media + file + ".mp4", null);
    const at = (box, offset) => bytes.readUInt32BE(bytes.indexOf(box) + offset);
    assert.ok(bytes.includes("avc1"));
    assert.ok(bytes.indexOf("moov") < bytes.indexOf("mdat"));
    assert.equal(at("stts", 8), 1);
    assert.equal(at("stts", 12), frames);
    assert.equal(at("stts", 16) * 1000 / at("mdhd", 16), step);
    const starts = [...html.matchAll(/<button [^>]*data-seek="([\d.]+)"[^>]*aria-controls="([^"]+)"/g)]
      .filter(m => m[2] === id).map(m => Math.round(+m[1] * 1000));
    assert.equal(starts.length, count);
    for (const [i,t] of starts.entries()) {
      assert.equal(t % step, 0);
      assert.ok(t >= 0 && t < frames * step && (!i || t > starts[i-1]));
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
  const document = {querySelector:selector=>selector==="input#forecast"?slider:{},querySelectorAll:()=>[]};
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

test("Historical and adapted trials remain separate with matching scores and chronology", () => {
  for (const [i, evidence] of [
    [0, ["1,500 步","4,600 步","3.81 mm","4.07 mm"]],
    [1, ["D405","Gemini 2","45/50","39/50"]],
    [2, ["322","341","6.793","13.222","9/12"]],
    [3, ["2/127","122/127","直接补偿","0.24 秒"]],
    [4, ["28,568","123/123","96 个权重","14,284"]],
    [5, ["192/360","0/360","340/360","359 次","0.2044","8.566"]],
    [6, ["1,252","10.038","9/10 板","10/10 板","事后"]],
    [7, ["125,579","173/180","12/202","16/202","424"]],
    [8, ["1/10","5/10","10/10","180/180","171/180 件","2/10 板","1,681,697","95 毫米","355 次","真机尚未部署"]],
    [9, ["v1.1.0","算法适配层已完成，真机尚未部署","角度取整","控制时序","480 步","960 毫秒","2/10 板","10/10 板"]],
  ]) for (const term of evidence) assert.ok(stories[i].includes(term), "Part "+(i+1)+" missing "+term);
  assert.equal(stories[3].match(/122\/127/g).length, 2);
  const data = stories[8].split('<table class="reruns">')[1].split("</table>")[0];
  assert.deepEqual([...data.matchAll(/<td>([^<]+)<\/td>/g)].map(m=>m[1]),
    ["1/10","163","78","5/10","175","52","10/10","180","41"]);
  assert.equal(new Set([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1])).size,pages.length+1);
});

test("Legacy anchors cannot act as widgets or inherit visual graph marks", async () => {
  const css = await read("assets/css/pick-mastery.css");
  // The index reuses these fragment IDs on fallback links. Scope widget styles to their component.
  for (const [, id] of home.matchAll(/<a id="([\w-]+)" href="[^"#]+#\1">/g)) {
    assert.doesNotMatch(css, new RegExp("(?:^|[{},])\\s*#" + id + "(?![\\w-])(?=[^{}]*\\{)", "m"), id);
  }
  assert.match(css, /\.legacy a\s*\{[^}]*display:\s*none/);
  assert.match(css, /\.legacy a:target\s*\{[^}]*display:\s*block/);
  assert.ok(home.includes('id="forecast"'));
  assert.ok(stories[4].includes('<input type="range" id="forecast"'));
  for (const page of stories) assert.doesNotMatch(page, /<i>/);
  const counts = [...stories[4].matchAll(/class="fail-count" aria-hidden="true">(.*?)<\/span><b>(\d+)<\/b>/g)];
  assert.deepEqual(counts.map(m=>(m[1].match(/<span>/g) || []).length),[11,1,2,0]);
  assert.deepEqual(counts.map(m=>Number(m[2])), [11,1,2,0]);
});

test("The adapter log shows four aggregate gap changes for all 180 releases", async () => {
  const page = stories[9];
  assert.ok(page.includes('href="pick-mastery-09-dynamics.html#result"'));
  assert.ok(page.includes('href="pick-mastery-08-retarget.html#channels"'));
  assert.match(page,/空载模型估算/);
  assert.match(page,/没有用整数角度重跑整板/);
  assert.match(page,/硬件接口只做离线校验/);
  assert.match(page,/向零截断/);
  const plot = page.split('<figure class="gap-plot">')[1].split("</figure>")[0];
  const rows = [...plot.matchAll(/<label>.*?aria-describedby="([\w-]+)"[^>]*>.*?<small>(\d+) 次<\/small>.*?--delta:([\d.]+)".*?<b>\+([\d.]+)<\/b><\/label>/g)];
  assert.deepEqual(rows.map(m => Number(m[2])), [20, 10, 110, 40]);
  assert.deepEqual(rows.map(m => Number(m[4])), [0.444, 0.490, 0.791, 1.094]);
  const samples = [];
  for (const [,id, count, width, label] of rows) {
    assert.equal(width, label);
    const result = plot.split('id="' + id + '"')[1].split('</div>')[0];
    const [,before, after] = result.match(/([\d.]+) → ([\d.]+) mm/);
    assert.equal((Number(after) - Number(before)).toFixed(3), label);
    samples.push(...Array(Number(count)).fill(Number(label)));
  }
  assert.equal(samples.length, 180);
  assert.equal(samples.filter(n => n>1).length, 40);
  assert.equal((samples[89]+samples[90])/2, 0.791);
  assert.equal((plot.match(/ checked/g) || []).length, 1);
});

test("The time diagram distinguishes simulated steps, state snapshots and the separate arm service", async () => {
  const page = stories[9];
  const clock = page.split('<figure class="clock-plot">')[1].split("</figure>")[0];
  const style = await read("assets/css/ppo-adapter.css");
  const ticks = [...clock.matchAll(/<small>(\d+) ms<\/small>.*?--periods:(\d+)"/g)];
  assert.deepEqual(ticks.map(m => [Number(m[1]),Number(m[2])]), [[2,60],[24,5],[30,4]]);
  const points = [...clock.matchAll(/name="clock" value="(\d+)" aria-describedby="([\w-]+)"/g)];
  assert.deepEqual(points.map(m => Number(m[1])), [30,60,90,120]);
  for (const [,ms,id] of points) {
    const text = clock.split('id="' + id + '"')[1].split("</div>")[0];
    assert.ok(text.includes("第 " + (ms / 2) + " 个仿真步"));
    assert.ok(text.includes("<b>" + (ms - ms % 24) + " ms</b>"));
    assert.ok(text.includes("相差 <b>" + (ms % 24) + " ms</b>"));
    assert.ok(style.includes('[value="'+ms+'"]:checked) { --mark:' + (ms / 120 * 100) + '%'));
  }
  assert.equal((clock.match(/ checked/g) || []).length, 1);
  assert.match(page,/另一套 CR5 轨迹服务/);
  assert.match(page,/真机的响应和 P3 的收发周期都没测过/);
});

test("Each catalogue title follows its article, including the stage of the last PPO update", () => {
  const entries = [...home.matchAll(/<span class="entry-text"><strong>(.*?)<\/strong>/g)];
  assert.equal(entries.length, pages.length);
  stories.forEach((text, i) => {
    const title = text.match(/<h1>(.*?)<span>(.*?)<\/span><\/h1>/);
    const full = title[1]+"，"+title[2];
    assert.equal(entries[i][1].replace(/<\/?span[^>]*>/g, ""), full);
    assert.ok(text.includes(" · "+full+" · 余旺</title>"));
    assert.equal(text.match(/<meta name="description" content="([^"]+)"/)[1],
      text.match(/<meta property="og:description" content="([^"]+)"/)[1]);
  });
  for (const path of ["assets/css/pick-mastery.css", "assets/js/pick-mastery.js"]) {
    const hashes = [home, ...stories].map(text => text.split(path+"?v=")[1].split('"')[0]);
    assert.equal(new Set(hashes).size, 1);
  }
});

test("Catalogue, article and cross-series bookmarks resolve to unique targets", async () => {
  const docs = new Map([[post.url, home], ...pages.map((p,i)=>[p,stories[i]])]);
  for (const [self, text] of [...docs]) {
    const ids = [...text.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length, new Set(ids).size, self);
    for (const [,file,hash] of text.matchAll(/href="([\w.-]*?)#([\w-]+)"/g)) {
      const name = file || self;
      if (!docs.has(name)) docs.set(name, await read(name));
      const target = docs.get(name);
      assert.ok(target.includes('id="'+hash+'"'), self+' → '+name+'#'+hash);
    }
  }
});

test("Paired studies distinguish eligibility, a nonzero command and a pass", () => {
  const drift=stories[0].match(/有 (\d+) 次更接近起点，另 (\d+) 次偏得更远/);
  assert.equal(Number(drift[1])+Number(drift[2]),100);
  const ranked=stories[2].match(/首选可行的有 <strong>(\d+)<\/strong>.*?PPO 是 <strong>(\d+)<\/strong>.*?有 (\d+) 件的首选.*?另有 (\d+) 件/);
  assert.equal(Number(ranked[1])+Number(ranked[3])-Number(ranked[4]),Number(ranked[2]));
  assert.match(stories[2], /106 件，四个候选都过不了预演/);
  assert.match(stories[3], /254 次有效观测.*0 次/);
  const paired=stories[3].match(/两边都过的有 (\d+) 件.*?单独过了 (\d+) 件.*?还有 (\d+) 件都没过/);
  const [both,perGroup,neither]=paired.slice(1).map(Number);
  assert.equal(both+2*perGroup+neither,127);
  assert.equal(both+perGroup,122);
  assert.match(stories[4], /36 项固定/);
  assert.match(stories[4], /108 \+ 15 = 123 项/);
  for (const deg of ["0.282°","1.253°","1.152°","0.110°"]) assert.ok(stories[4].includes(deg));
});

function parseTimecode(text) {
  const [,minute,second,ms] = text.match(/^(\d\d):(\d\d)\.(\d\d\d)$/);
  return (Number(minute)*60+Number(second))*1000+Number(ms);
}

test("All 18 V1 replay cues retain the separately recorded 2 ms control boundaries", () => {
  const cues = [...stories[5].matchAll(/data-at="([0-9:.]+)"[^>]*data-control="([0-9:.]+)"/g)];
  assert.equal(cues.length, 18);
  const deltas = cues.map(([,stamp,command]) => {
    const a = parseTimecode(stamp), b = parseTimecode(command);
    assert.equal(a % 24, 0);
    assert.equal(b % 2, 0);
    assert.ok(b >= a && b-a < 24);
    return b-a;
  });
  assert.deepEqual(deltas, [6,8,18,18,0,6,18,2,4,12,18,6,22,14,12,18,18,12]);
  assert.deepEqual(cues.at(-1).slice(1), ["03:58.776", "03:58.788"]);
  assert.deepEqual([...stories[5].matchAll(/data-field="(\w+)"/g)].map(m=>m[1]), ["at","control","depth"]);
  assert.doesNotMatch(stories[6], /03:58\.776，手指放开/);
  assert.match(stories[6], /04:24\.884/);
});

test("Static contact samples and interference frames stay separate from dynamic placement", () => {
  const s = stories[7];
  const totals = [...s.split('<table class="static-check">')[1].split("</table>")[0]
    .matchAll(/<td[^>]*>(\d+)(?:\/(\d+))?<\/td>/g)].map(m=>[Number(m[1]),Number(m[2] || 0)]);
  const frames = 180*5+22*3, grips = 180+22;
  assert.deepEqual(totals, [[173,180],[180,180],[167,180],[174,180],[931,frames],[959,frames],
    [12,grips],[16,grips],[277,0],[165+259,0]]);
  assert.match(s, /手部.*165 帧.*259 帧.*连杆/);
  const trace = s.split('<figure class="contact-trace">')[1].split("</figure>")[0];
  const rows = [...trace.matchAll(/<time datetime="PT([\d.]+)S">([^<]+)<\/time><b>([^<]+)<\/b>/g)];
  assert.deepEqual(rows.map(m=>m[3]), ["双指接触","仅食指接触","双指接触","双指接触","双指接触"]);
  for (const [,sec,stamp] of rows) assert.equal(Math.round(+sec*1000),parseTimecode(stamp));
  assert.equal(rows[1][2], "03:55.344");
  assert.equal(rows.at(-1)[2], "03:58.776");
});

test("Per-board counts reconcile with the three P3 trials and nine wrist rejections", () => {
  const s = stories[8];
  const grid = s.split('<table class="board-audit">')[1].split("</table>")[0];
  const boards = [...grid.matchAll(/scope="row">(\d+)<\/th><td>(\d+)<\/td><td>(\d+)<\/td><td>(.*?)<\/td>/g)];
  assert.equal(boards.length,10);
  assert.deepEqual(boards.map(m=>+m[1]),Array.from({length:10},(_,i)=>i+1));
  assert.deepEqual([2,3].map(col=>boards.reduce((n,m)=>n+Number(m[col]),0)),[163,175]);
  assert.deepEqual(boards.filter(m=>+m[3]===17).map(m=>+m[1]),[1,2,4,8,9]);
  assert.deepEqual(boards.filter(m=>m[4]==="全部通过").map(m=>+m[1]),[5,8]);
  const bad = boards.filter(m=>m[4]!=="全部通过").flatMap(m=>m[4].split("<br>"));
  assert.equal(bad.filter(s=>s.endsWith("°")).length,8);
  assert.deepEqual(bad.filter(s=>s.endsWith("mm")),["身 1.063 mm"]);
  assert.equal(10*18 - bad.length, 171);
  assert.match(boards[5][4],/能 \+1.373°/);
  assert.match(s,/\+0.857°/);
  assert.match(s,/140,138 帧/);
});

test("The 960 ms tile opening ends before the independent 180 ms wait and retreat", async () => {
  const trace = stories[9].split('<figure class="release-trace">')[1].split("</figure>")[0];
  const stages = [...trace.matchAll(/<li><time datetime="PT([\d.]+)S">([^<]+)<\/time><span>(.*?)<\/span><b>(\d+) ms<\/b>/g)];
  const durations = stages.map(m=>Number(m[4]));
  assert.deepEqual(durations, [240,720,180,700,280]);
  let cursor=145300;
  for(const [,sec,stamp,,ms] of stages) {
    assert.equal(parseTimecode(stamp),cursor);
    assert.equal(Math.round(+sec*1000),cursor);
    cursor+=Number(ms);
  }
  assert.equal(cursor,147420);
  assert.equal((durations[0]+durations[1])/2,480);
  assert.equal(parseTimecode(stages[3][2])-parseTimecode(stages[0][2]),1140);
  assert.ok(stories[9].includes("1,140 毫秒"));
  const style=await read("assets/css/pick-mastery.css");
  assert.ok(style.includes("grid-template-columns:"+durations.map(ms=>ms+"fr").join(" ")));
});
