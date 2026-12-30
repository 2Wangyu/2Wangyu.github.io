import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { BLOG_POSTS } from "../assets/js/blog-data.js";

const root = new URL("../", import.meta.url);
const file = path => new URL(path, root);
const read = path => readFile(file(path), "utf8");
const series = [
  ["libero", "libero-sol", "libero-retry", "libero-astra", "libero-video", "libero-tools", "libero-place"],
  ["hand-sim2real", "hand-01-calibration", "hand-02-curves", "hand-03-follow"],
  ["soda-real", "soda-grasp", "soda-vision", "soda-pry", "soda-retreat", "soda-planning", "soda-handover"]
];
const standalone = ["soda-pi05", "jaka", "codex-claude"];
const names = [...series.flat(), ...standalone];
const articles = new Map(await Promise.all(names.map(async name => [name, await read(name + ".html")])));
const text = s => s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, "").replace(/\s+/g," ").trim();
const tags = (s,name) => s.match(new RegExp("<" + name + "\\b[^>]*>", "g")) ?? [];
const attr = (s,name) => s.match(new RegExp("\\s" + name + '="([^"]*)"'))?.[1];
const ids = s => [...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const target = (tag, name="href") => attr(tag,name)?.replaceAll("&amp;","&");
const base = "https://2wangyu.github.io/";

test("All six project journals have consistent index cards, titles and share URLs", () => {
  assert.equal(articles.size,21);
  for (const [name, page] of articles) {
    const url = base + name + ".html";
    const og = prop => attr(tags(page,"meta").find(t => attr(t,"property") === "og:" + prop), "content");
    const title = page.match(/<title>(.+?)<\/title>/)[1];
    assert.equal(og("url"), url);
    assert.equal(target(tags(page,"link").find(t => attr(t,"rel") === "canonical")), url);
    assert.equal(title, og("title") + " · 余旺");
    assert.equal(og("description"), attr(tags(page,"meta").find(t => attr(t,"name") === "description"),"content"));
    assert.equal(tags(page,"h1").length,1,name);
    const h1 = text(page.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]).replace(/[\s，]/g,"");
    assert.ok(og("title").replace(/[\s，]/g,"").endsWith(h1),name);
    const card = BLOG_POSTS.find(p => p.url === name + ".html");
    if (card) assert.equal(title, card.title + " · 余旺");
  }
  for (const [hub,...children] of series) {
    const post = BLOG_POSTS.find(p => p.url === hub + ".html");
    assert.equal(post.episodes,children.length);
    assert.ok(post.action.includes(String(children.length)));
    for (const child of children) assert.ok(articles.get(hub).includes('href="' + child + '.html"'));
  }
  for (const name of standalone) assert.ok(BLOG_POSTS.some(post => post.url === name + ".html"));
});

test("Published copy uses declarative headings and contains no private filesystem paths", () => {
  for (const [name,page] of articles) {
    assert.ok(text(page).includes("我"),name);
    assert.doesNotMatch(text(page),/[?？]/,name);
    assert.doesNotMatch(page,/？|file:\/\/|[CD]:[\\\/]|\/home\/ubuntu\/|127\.0\.0\.1|wxid_[a-z0-9]+/i,name);
    for (const heading of page.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/g)) {
      assert.doesNotMatch(text(heading[1]), /为什么|怎么做|如何|吗$|能不能|是否该/);
    }
  }
  for (const post of BLOG_POSTS) assert.doesNotMatch([post.title,post.theme,post.summary,post.action].join(" "),/[?？]/);
});

test("Project links, local attachments, fallback images and fragments all resolve", async () => {
  const checks = new Set();
  const pages = new Map([...articles].map(([key,value])=>[key + ".html",value]));
  for (const [name,page] of articles) {
    const targets = ids(page);
    assert.equal(new Set(targets).size,targets.length,name);
    for (const img of tags(page,"img")) assert.ok(attr(img,"alt") !== undefined, name);
    for (const m of page.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
      const url = new URL(m[1].replaceAll("&amp;","&"),base + name + ".html");
      assert.ok(["https:","mailto:"].includes(url.protocol), m[1]);
      if (url.origin !== new URL(base).origin) continue;
      const local = decodeURIComponent(url.pathname.slice(1)) || "index.html";
      if (!checks.has(local)) {
        assert.ok((await stat(file(local))).isFile(),name + " → " + local);
        checks.add(local);
      }
      if (!url.hash || !local.endsWith(".html")) continue;
      if (!pages.has(local)) pages.set(local,await read(local));
      assert.ok(ids(pages.get(local)).includes(decodeURIComponent(url.hash.slice(1))), name + " → " + m[1]);
    }
  }
});

test("Reading order is reciprocal and every chapter has exactly one active section", () => {
  for (const [hub,...children] of series) {
    for (const [index,name] of children.entries()) {
      const anchors = tags(articles.get(name),"a");
      const links = rel => anchors.filter(a=>attr(a,"rel") === rel).map(a=>target(a));
      assert.deepEqual(links("prev"),[(children[index-1] ?? hub) + ".html"]);
      assert.deepEqual(links("next"),[children[index+1] ? children[index+1] + ".html" : hub + ".html#series"]);
      const current = anchors.filter(a=>attr(a,"aria-current")==="page" && target(a)!=="blog.html");
      assert.deepEqual(current.map(a=>target(a)), [name + ".html"]);
    }
  }
  for (const name of standalone) {
    const page = articles.get(name);
    const nav = page.match(/<nav[^>]*\brn-toc\b[^>]*>([\s\S]+?)<\/nav>/)[1];
    const links = tags(nav,"a").map(a=>target(a).slice(1));
    assert.ok(links.length>=4);
    assert.equal(new Set(links).size,links.length);
    for (const id of links) assert.ok(ids(page).includes(id));
  }
});

test("Every old LIBERO and hand bookmark resolves to a normal section without a redirect chain", async () => {
  const script = await read("assets/js/reading.js");
  for(const [name,expected] of [["libero",9],["hand-sim2real",16]]) {
    const moved = tags(articles.get(name),"a").filter(a=>a.includes(" data-moved"));
    assert.equal(moved.length,expected);
    for(const a of moved) {
      const old = attr(a,"id");
      const url = new URL(target(a),base);
      const page = articles.get(url.pathname.slice(1,-5));
      const id = url.hash.slice(1);
      assert.ok(id && ids(page).includes(id));
      assert.ok(!tags(page,"a").some(a=>a.includes(" data-moved") && attr(a,"id")===id));
      const redirects = [];
      const location = {hash:"#"+old,origin:url.origin,replace:v=>redirects.push(v)};
      const link = {origin:url.origin,href:url.href,matches:sel=>sel==="a[data-moved]"};
      const document = {getElementById:id=>id===old ? link : null,querySelector:()=>null};
      runInNewContext(script,{location,document,addEventListener(){}});
      assert.deepEqual(redirects,[url.href]);
      link.origin = "https://example.org";
      runInNewContext(script,{location,document,addEventListener(){}});
      assert.equal(redirects.length,1);
    }
  }
});

test("24 shared tasks keep five retests separate from the seven scored held-out tasks", () => {
  const raw = articles.get("libero").match(/<details id="paired">([\s\S]*?)<\/details>/)[1];
  const rows = [...raw.matchAll(/<tr data-task="([^"]+)">([\s\S]*?)<\/tr>/g)].map(([,id,row]) => ({
    id, results: [...row.matchAll(/<td>(.*?)<\/td>/g)].map(m=>text(m[1])), link:row.includes('href="libero-video.html#'+id+'"')
  }));
  const available = ids(articles.get("libero-retry")).filter(id=>id.startsWith("libero_"));
  assert.deepEqual(rows.map(r=>r.id).sort(),available.sort());
  assert.equal(rows.length,24);
  assert.ok(rows.every(r=>r.results.length===3 && r.results[0].startsWith("未→过")));
  assert.deepEqual(rows.filter(r=>r.results[1]==="过→过").map(r=>r.id),["libero_90-26","libero_90-43"]);
  assert.deepEqual(rows.filter(r=>r.results[1].includes("*")).map(r=>r.id),["libero_90-85"]);
  const formal = rows.filter(r=>r.link);
  assert.equal(formal.length,7);
  assert.deepEqual(formal.filter(r=>r.results[2]==="过→—").map(r=>r.id),["libero_spatial-4","libero_spatial-9"]);
  assert.equal(formal.filter(r=>r.results[2]==="未→过").length,5);
  assert.ok(rows.filter(r=>!r.link).every(r=>r.id.startsWith("libero_90-") && r.results[2].endsWith("→过")));
});

test("Development, held-out checks, free tool choice and isolated placement stay distinct", () => {
  const gallery = text(articles.get("libero-video"));
  for(const metric of ["270/270", "32/40", "21/40"]) assert.ok(gallery.includes(metric));
  const tools = text(articles.get("libero-tools"));
  assert.match(tools,/TurboVLA/);
  assert.match(tools,/GPT-6\.1 Sol/);
  assert.match(tools,/0\/5.*8 次 pick、0 次 place/);
  const fix = text(articles.get("libero-place"));
  assert.match(fix,/69 \/ 120.*118 \/ 120/);
  assert.match(fix,/105 步.*120 步.*短动作/);
  assert.match(fix,/碰柜体/);
});

test("P2 marker samples remain distinct from the P3 model and separate mesh check", () => {
  const follow = articles.get("hand-03-follow");
  const samples = JSON.parse(follow.match(/const mm=(\[.*?\]);/)[1]);
  assert.equal(samples.length,19);
  assert.deepEqual(samples.slice(8,12),[2.4,2.4,2.4,2.4]);
  assert.equal(Math.min(...samples),2.4);
  assert.match(text(follow),/合成动作/);
  assert.match(text(follow),/0\.104.*0\.147/);
  assert.match(text(articles.get("hand-02-curves")),/7,644/);
});

test("Codex article preserves its original publication and limits its token claim", () => {
  const post = BLOG_POSTS.find(p=>p.url === "codex-claude.html");
  const html = articles.get("codex-claude");
  assert.equal(post.sourceUrl,"https://juejin.cn/post/7687865854437474354");
  assert.ok(html.includes('href="' + post.sourceUrl + '"'));
  assert.match(text(html), /79 个 Python.*11 个 YAML/);
  assert.match(text(html), /没有做同一任务的用量对照/);
});

test("Task numbers and validation scene IDs return the correct journal in search", async () => {
  const {searchPosts} = await import("../assets/js/blog-store.js");
  const matches = term => searchPosts(BLOG_POSTS,term).map(p=>p.url);
  for (const suite of ["LIBERO-90", "LIBERO-10", "LIBERO-Object", "LIBERO-Spatial", "LIBERO-Goal"]) {
    assert.deepEqual(matches(suite),["libero.html"]);
  }
  const taskIds = new Set(["libero-retry","libero-video"].flatMap(name => ids(articles.get(name)).filter(id=>id.startsWith("libero_"))));
  assert.equal(taskIds.size,57);
  for (const id of taskIds) assert.deepEqual(matches(id),["libero.html"],id);
  const scenes = ids(articles.get("soda-pi05")).filter(id=>id.startsWith("episode_"));
  assert.equal(scenes.length,20);
  for (const id of scenes) assert.deepEqual(matches(id),["soda-pi05.html"],id);
  assert.deepEqual(matches("episode_0002"),[]);
});

test("Paired GPT runs report ten individual budgets and the eight recorded picks", () => {
  const html = articles.get("libero-tools").match(/<details id="paired-runs">([\s\S]*?)<\/details>/)[1];
  const attempts = [...html.matchAll(/class="rn-budget"><span>(\d+) 步<\/span> <span>([\d.]+) 秒<\/span>/g)];
  assert.deepEqual(attempts.map(a=>+a[1]),[277,278,300,286,250,239,520,520,429,520]);
  assert.ok(attempts.every(a=>+a[2] > 0 && +a[2] <= 120));
  assert.deepEqual([...html.matchAll(/选了 (\d+) 次 pick/g)].map(m=>+m[1]),[3,0,0,1,4]);
  assert.equal(new Set([...html.matchAll(/href="libero-video\.html#([^"]+)"/g)].map(m=>m[1])).size,5);
});
