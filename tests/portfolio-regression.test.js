import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { searchPosts } from "../assets/js/blog-store.js";
import { BLOG_POSTS } from "../assets/js/blog-data.js";

const base = new URL("../", import.meta.url);
const pages = new Map();
for (const name of await readdir(base)) {
  if (name.endsWith(".html")) pages.set(name, await readFile(new URL(name, base), "utf8"));
}
test("all root pages use portfolio typography and navigation", () => {
  for (const [name, html] of pages) {
    assert.match(html, /assets\/css\/portfolio\.css/, name);
    assert.match(html, /aria-label="主要导航"/, name);
    assert.doesNotMatch(html, /assets\/css\/styles\.css/, name);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(ids.length, new Set(ids).size, name);
  }
});
test("relative pages, assets, and section anchors resolve", async () => {
  for (const [name, html] of pages) {
    for (const [,ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (/^(?:mailto:|tel:|https?:|\/)/.test(ref)) continue;
      const target = new URL(ref, new URL(name, base));
      const file = target.pathname.split("/").pop();
      const body = pages.get(file);
      if (target.hash) assert.ok(body?.includes('id="'+target.hash.slice(1)+'"'), name + " → " + ref);
      target.hash = target.search = "";
      assert.ok((await stat(target)).size > 0, name + " → " + ref);
    }
  }
});
test("each of 40 formal episodes has its own preview and matching clip", () => {
  const gallery = pages.get("libero-video.html");
  const rows = [...gallery.matchAll(/<details class="entry"[^>]+id="([^"]+)"[^>]*>([\s\S]*?)<\/details>/g)];
  assert.equal(rows.length,40);
  for(const [,id,html] of rows) {
    assert.ok(html.includes("frames/"+id+".png"),id);
    const clip = html.match(/task_\d+_([a-f\d]+)\.mp4/)[1];
    assert.ok(html.includes("回合 "+clip),id);
  }
  for (const [label,count] of [["两项均通过",21],["仅官方通过",11],["官方未通过",8]]) {
    assert.equal(gallery.split('data-verdict="'+label+'"').length-1,count);
  }
});
test("both camera views exist at each selected observation",async()=>{
  const stages = [...pages.get("libero-video.html").matchAll(/data-step="(\d+)"/g)];
  assert.equal(stages.length,5);
  for(const [,id] of stages) for(const cam of ["agentview","robot0_eye_in_hand"]) {
    assert.ok((await stat(new URL("assets/libero/frames/moka-"+cam+"-"+id+".png",base))).size>1000);
  }
});
test("the 24 Sol tasks have 115 attempt notes",()=>{
  const records=pages.get("libero-retry.html");
  assert.equal(records.match(/class="entry"/g).length,24);
  assert.equal(records.match(/class="attempt"/g).length,115);
});
test("search matches combinations of topic, date and title",()=>{
  assert.deepEqual(searchPosts(BLOG_POSTS,"2026-12 机器人 GPT").map(p=>p.slug),["libero"]);
  assert.equal(searchPosts(BLOG_POSTS,"2026-09 LIBERO").length,0);
});

test("JAKA teaching project has five sources and a local demo", async () => {
 const page=pages.get("jaka.html");
 assert.equal(new Set(page.match(/https:\/\/juejin\.cn\/post\/\d+/g)).size,5);
 assert.equal(searchPosts(BLOG_POSTS,"JAKA")[0].url,"jaka.html");
 assert.equal([...page.matchAll(/data-t="/g)].length,4);
 assert.ok((await stat(new URL("assets/jaka/lab.mp4",base))).size>100000);
});
