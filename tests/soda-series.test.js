import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");
const hub = await read("soda-real.html");
const names = ["grasp", "vision", "pry", "retreat", "planning", "handover"].map(s => "soda-" + s + ".html");
const pages = await Promise.all(names.map(read));
const tags = (html, name) => [...html.matchAll(new RegExp("<" + name + "\\b[^>]*>", "g"))].map(([tag]) => tag);
const attr = (tag, key) => tag.match(new RegExp("\\s" + key + '="([^"]*)"'))?.[1];
const href = tag => attr(tag, "href")?.replaceAll("&amp;", "&");

test("Soda: six ordered notes have reciprocal links, a selected chapter and a way back", () => {
  assert.deepEqual(tags(hub, "a").filter(a => attr(a,"class") === "episode").map(href), names);
  pages.forEach((page, i) => {
    const links = tags(page, "a");
    const notes = links.filter(a => names.includes(href(a)) && !attr(a,"rel"));
    assert.deepEqual(notes.map(href), names);
    assert.deepEqual(notes.filter(a => attr(a,"aria-current") === "page").map(href), [names[i]]);
    assert.equal(href(links.find(a => attr(a,"rel") === "prev")), names[i-1] ?? "soda-real.html");
    assert.equal(href(links.find(a => attr(a,"rel") === "next")), names[i+1] ?? "soda-real.html#series");
    assert.ok(links.map(href).includes("soda-real.html#series"));
  });
});

test("Soda: playback cues are chronological, match their clock labels and cover every note", () => {
  const buttons = tags(hub, "button").filter(b => attr(b,"data-at"));
  assert.deepEqual(buttons.map(b => +attr(b,"data-at")), [0,10,15,35,46,52,58,64]);
  assert.deepEqual(new Set(buttons.map(b => attr(b,"data-article"))), new Set(names));
  for (const b of buttons) {
    const s = +attr(b,"data-at");
    const clock = [Math.floor(s/60), s%60].map(n => String(n).padStart(2,"0")).join(":");
    assert.ok(hub.includes(b + "<time>" + clock + "</time>"));
  }
  assert.match(hub, /id="rate"/);
  assert.match(hub, /id="film"/);
  assert.match(hub, /id="series"/);
});

test("Soda: sidebar, stills and captions all preserve the source note and exact second", () => {
  const times = [[10,15],[15],[39,50],[55,58],[28],[64]];
  pages.forEach((page, i) => {
    const replay = tags(page,"a").map(href).filter(s => s?.startsWith("soda-real.html?t="));
    const expected = times[i].map(t => "soda-real.html?t=" + t + "&from=" + (i+1) + "#film");
    assert.deepEqual(new Set(replay), new Set(expected), names[i]);
    assert.equal(replay.length, i === 2 ? 2 : 2 + times[i].length);
    assert.match(page, /id="watch"/);
  });
  assert.match(pages[2], /src="assets\/soda\/pry-slow\.mp4"/);
});

test("Soda: printed intervals and wall time agree with the downloadable trace", async () => {
  const intervals = (await read("assets/soda/timing.csv")).trim().split(/\r?\n/).slice(1);
  let elapsed = 0;
  assert.equal(intervals.length, 5);
  for (const line of intervals) {
    const [label, start, end, duration] = line.split(",");
    assert.equal(+start, elapsed);
    assert.ok(Math.abs(+end - start - duration) < 0.0002);
    assert.ok(pages[4].includes(label) && pages[4].includes(Number(duration).toFixed(2) + " 秒"));
    elapsed = +end;
  }
  assert.equal(elapsed.toFixed(2), "24.51");
});

test("Soda: the two depth samples stay centered on their original camera pixels", () => {
  const photo = tags(pages[1],"img").find(img => attr(img,"src").endsWith("teaching-1029.png"));
  const size = ["width", "height"].map(k => Number(attr(photo,k)));
  const pins = tags(pages[1],"span").filter(t => attr(t,"class")?.startsWith("pin "));
  const pixels = pins.map(t => Array.from(attr(t,"style").matchAll(/([\d.]+)%/g),
    ([,percent], axis) => Math.floor(size[axis] * percent / 100)));
  assert.deepEqual(pixels, [[633,337],[683,327]]);
  const grids = [...pages[1].matchAll(/class="samples"[^>]*>(.*?)<\/div>/g)];
  const values = grids.map(([,html]) => [...html.matchAll(/<span[^>]*>([^<]*)<\/span>/g)].map(m=>m[1]));
  assert.deepEqual(values.map(v => v.length), [49,49]);
  assert.ok(values[0].every(v => v === "·"));
  assert.ok(values[1].every(v => Number(v) > 0));
  assert.equal(values[1].map(Number).sort((a,b) => a-b)[24],439);
});

test("Soda: keep the two handovers separate and distinguish unexecuted stages", () => {
  const table = pages[5].match(/<table class="compare"[^>]*>[\s\S]*?<\/table>/)[0];
  const times = [...table.matchAll(/<tr>([\s\S]+?)<\/tr>/g)].slice(1).map(row =>
    [...row[1].matchAll(/<td>(.*?)<\/td>/g)].map(([,s]) => s === "—" ? null : parseFloat(s)));
  assert.deepEqual(times.map(t=>t[0]), [58.11,79.52,79.56,null,null,80.46]);
  assert.deepEqual(times.map(t=>t[1]), [53.07,80.49,80.52,83.83,85.51,89.18]);
});

test("Soda: the article cross-tab reconciles with all 214 records including stops and skipped runs", async () => {
  const raw = (await read("assets/soda/stage-counts.csv")).trim().split(/\r?\n/).slice(1).map(s => s.split(","));
  const tab = pages[5].match(/<table class="matrix">[\s\S]*?<\/table>/)[0];
  const table = [...tab.matchAll(/<tr>([\s\S]+?)<\/tr>/g)].slice(1).map(row => [...row[1].matchAll(/<td>(\d+)<\/td>/g)].map(m => +m[1]));
  const counts = ["succeeded","failed","aborted","skipped","pending","all"].map(p =>
    ["complete","failed","aborted","running","all"].map(s =>
      raw.filter(([phase,state]) => (p === "all" || phase === p) && (s === "all" || state === s)).reduce((sum,r) => sum + Number(r[2]), 0)
    )
  );
  assert.deepEqual(table, counts);
  assert.deepEqual(table[0], [5,27,1,0,33]);
  assert.deepEqual(table.at(-1), [9,171,33,1,214]);
});
