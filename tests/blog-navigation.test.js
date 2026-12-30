import { test } from "node:test";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";

const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");
const [hub, sol, retry, astra, gallery, lab, hand, source] = await Promise.all([
  "libero.html", "libero-sol.html", "libero-retry.html", "libero-astra.html",
  "libero-video.html", "jaka.html", "hand-sim2real.html", "libero-notes.js"
].map(read));
const ids = html => [...html.matchAll(/<details class="entry"[^>]* id="([^"]+)"/g)].map(m => m[1]);
const links = html => [...html.matchAll(/href="libero-retry\.html#([^"]+)"/g)].map(m => m[1]);

test("All 24 Sol and Astra cases lead to the same records as the index", () => {
  const targets = ids(retry).sort();
  assert.equal(targets.length, 24);
  assert.deepEqual(links(hub.split('<details id="cases">')[1].split("</details>")[0]).sort(), targets);
  assert.deepEqual(links(sol).sort(), targets);
  assert.deepEqual(links(astra).sort(), targets);
  assert.deepEqual(links(gallery).sort(), ids(gallery).filter(id => targets.includes(id)).sort());
  for (const [, id, body] of retry.matchAll(/<details class="entry" id="([^"]+)">([\s\S]+?)<\/details>/g)) {
    assert.equal(body.match(/class="attempt"/g).length, Number(body.match(/(\d+) 次<\/summary>/)[1]), id);
  }
});

test("Gallery and retry examples have distinct, full-width link targets", () => {
  for (const page of [gallery, retry]) {
    const block = page.match(/<div class="case-links[^"]*"[^>]*>([\s\S]*?)<\/div>/)[1];
    const targets = [...block.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(targets).size, 3);
    assert.ok(targets.every(id => ids(page).includes(id)));
  }
});

test("P2 and JAKA chapter links, video files and clocks agree", async () => {
  const follow = await read("hand-03-follow.html");
  const toc = lab.match(/<nav[^>]+id="contents"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const targets = [...toc.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(targets).size, 6);
  assert.ok(targets.every(id => lab.includes('id="' + id + '"')));
  assert.ok(lab.includes('href="#contents"'));
  for (const page of [hand, follow]) {
    const cuts = [...page.matchAll(/data-p2="(\d+)"[^>]+aria-controls="p2-player">(\d+):(\d+)/g)];
    assert.deepEqual(cuts.map(m => +m[1]), [0, 8]);
    for (const [,s,m,ss] of cuts) assert.equal(+s, m*60 + Number(ss));
  }
  for (const page of [hand, follow, lab]) {
    const media = page.match(/<video[^>]*src="([^"]+)"/)[1];
    assert.ok(page.split("</video>")[1].includes('href="' + media + '"'));
  }
  assert.doesNotMatch(lab, /libero-notes\.css/);
  const cues = [...lab.matchAll(/data-t="(\d+)"[^>]*><time>(\d+):(\d+)<\/time>/g)];
  assert.deepEqual(cues.map(m => +m[1]), [0,6,9,42]);
  for (const [,s,m,ss] of cues) assert.equal(Number(s), m*60 + Number(ss));
});

// Recreate a new document on Back, including browser form restoration after parsing.
function notes(state = null) {
  const events = new EventTarget();
  const controls = Array.from({length:3}, () => Object.assign(new EventTarget(), {value:""}));
  const output = {};
  const rows = ["90-8","90-81","90-85","object-0","10-3"].map(id => ({
    id:"libero_" + id, textContent:"libero_" + id, open:false, querySelector: () => null,
    dataset:{suite:id.startsWith("object") ? "Object" : "",verdict:"官方未通过"},
    scrollIntoView() { this.scrolled = true; }
  }));
  const location = new URL("https://example.org/libero-video.html");
  const link = Object.assign(new EventTarget(), {
    href:"https://example.org/libero-retry.html#libero_object-0", origin:location.origin,
    pathname:"/libero-retry.html", closest:() => rows[3]
  });
  const history = {state, replaceState(next) { this.state = structuredClone(next); }};
  const document = {
    getElementById: id => rows.find(row => row.id === id) || null,
    querySelectorAll: s => ({
      ".entry": rows, "details[id]": rows, "details[id][open]": rows.filter(r => r.open),
      "input,select": controls, select: controls.slice(1), "main a[href]": [link]
    })[s] ?? [],
    querySelector: s => ({input: controls[0], output})[s],
    createElement: () => ({setAttribute() {}}), body: {append() {}}
  };
  runInNewContext(source, {document, location, history, scrollY:0, innerHeight:720,
    addEventListener: events.addEventListener.bind(events), requestAnimationFrame: cb => cb()});
  return {controls, rows, output, history, link, show: () => events.dispatchEvent(new Event("pageshow"))};
}

test("Task search distinguishes 90-8 from 90-81 and accepts displayed suite names", () => {
  const {controls:[field],rows} = notes();
  for (const [q,id] of [["90-8","90-8"],["libero_90 / 08","90-8"],["Object 0","object-0"],["Long-3","10-3"]]) {
    field.value = q;
    field.dispatchEvent(new Event("input"));
    assert.deepEqual(rows.filter(r => !r.hidden).map(r => r.id), ["libero_"+id]);
  }
});

test("Returning from a retry reopens the selected card and restores all filter values", () => {
  const original = notes();
  const values = ["Object 0","Object","官方未通过"];
  original.controls.forEach((el,i) => {el.value = values[i];});
  original.rows[3].open = true;
  original.link.dispatchEvent(new Event("click"));
  const back = notes(original.history.state);
  back.show();
  assert.deepEqual(back.controls.map(el => el.value),values);
  assert.equal(back.output.textContent, "1 / 5 项");
  assert.ok(back.rows[3].open && back.rows[3].scrolled && !back.rows[3].hidden);
  const fresh = notes();
  fresh.show();
  assert.equal(fresh.output.textContent, "5 / 5 项");
  assert.ok(!fresh.rows[3].open);
});
