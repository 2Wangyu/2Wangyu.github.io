import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = page => readFile(new URL("../" + page, import.meta.url), "utf8");
const plain = html => html.replace(/<[^>]+>/g, "").replace(/\s+/g, "");
const [hub, p3, control, review] = await Promise.all([
  "pick-mastery.html", "pick-mastery-09-dynamics.html",
  "pick-mastery-04-feedback.html", "rua-06-codex.html"
].map(read));
const cases = plain(hub.split('id="shen"')[1].split('id="conclusion"')[0]);
const conclusion = plain(hub.split('id="conclusion"')[1]);

test("The two examples distinguish a simulated pose measurement from a mock glyph review", () => {
  const pose = plain(p3).match(/第(\d+)板的“身”平面偏了([\d.]+)毫米，超过([\d.]+)毫米/);
  assert.ok(pose);
  assert.ok(cases.includes("第" + pose[1] + "板·仿真记录"));
  for (const mm of pose.slice(2)) {
    assert.ok(cases.includes(mm + "mm") && cases.includes(mm + "毫米"));
  }
  assert.match(plain(review), /模拟回答.*“身”写成“心”/);
  assert.match(cases, /离线用例.*目标字牌身≠模拟回答心.*错字/);
  assert.match(conclusion, /各自验证.*真机.*单件.*不能直接比较成功率/);
});

test("The board reruns and the independent single-piece control agree with their source tables", () => {
  const table = p3.match(/<table class="reruns">([\s\S]*?)<\/table>/)[1];
  const scores = [...table.matchAll(/<td>(\d+)\/10<\/td>/g)].map(m => Number(m[1]));
  const bars = [...hub.matchAll(/<meter value="(\d+)" max="10"[^>]*><\/meter><b>(\d+)\/10 板<\/b>/g)];
  assert.equal(bars.length, 3);
  assert.deepEqual(bars.map(m => Number(m[1])), scores);
  assert.deepEqual(bars.map(m => Number(m[2])), scores);
  const paired = plain(control.split('id="comparison"')[1]).match(/加入跟踪偏差(\d+)\/127(\d+)\/127(\d+)\/127/);
  assert.ok(paired);
  assert.equal(paired[2], paired[3]);
  assert.ok(conclusion.includes("127件"));
  assert.ok(conclusion.includes("通过" + paired[1] + "件"));
  assert.ok(conclusion.includes("各通过" + paired[2] + "件"));
  assert.match(conclusion, /RUA没参加这次实验/);
});

test("Overview links point to existing articles and sections in both series", async () => {
  const links = [...hub.matchAll(/href="((?:pick-mastery-|rua-|#)[^"]+)"/g)].map(m => m[1]);
  for (const target of ["#results", "#shen", "pick-mastery-09-dynamics.html#criteria",
    "pick-mastery-10-adapter.html#deployment", "rua-06-codex.html#example",
    "rua-08-verification.html#result", "pick-mastery-04-feedback.html#comparison"]) {
    assert.ok(links.includes(target), target);
  }
  for (const link of new Set(links)) {
    const [path, id] = link.split("#");
    const doc = path ? await read(path) : hub;
    if (id) assert.ok(doc.includes('id="' + id + '"'), link);
  }
});
