import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { setImmediate } from "node:timers/promises";

const script = await readFile(new URL("../assets/js/soda-video.js", import.meta.url), "utf8");

// Drive the real event handlers with an explicitly controlled media clock and network.
function player({ saveData = false, seekable = true } = {}) {
  const video = Object.assign(new EventTarget(), {
    src: "https://example.org/assets/soda/demo.mp4",
    currentTime: 0, duration: 67, paused: true, readyState: 1, playbackRate: 1,
    seekable: { length: +seekable, end: () => 67 },
    getBoundingClientRect: () => ({top: 100, bottom: 500}),
    play() {
      this.paused = false;
      this.dispatchEvent(new Event("play"));
      return new Promise(resolve => this.addEventListener("playing", resolve, {once: true}));
    }
  });
  const buttons = [15,52,58].map(at => Object.assign(new EventTarget(), {
    dataset: {at: String(at)}, setAttribute() {}
  }));
  const status = {};
  const film = {
    querySelectorAll: () => buttons,
    querySelector: s => ({ video, "#film-status": status, "#rate": {classList: {toggle() {}}} })[s] ?? {}
  };
  const requests = [];
  let timer;
  const bar = {getBoundingClientRect: () => ({bottom: 76})};
  runInNewContext(script, {
    document: {querySelectorAll: () => [], querySelector: s => s === "#film" ? film : bar},
    location: {href: "https://example.org/soda-real.html"},
    window: new EventTarget(), innerHeight: 800, navigator: {connection: {saveData}},
    URL: class extends URL { static createObjectURL() { return "blob:complete"; } },
    AbortController,
    fetch: (url, {signal}) => new Promise(resolve => requests.push({
      url, signal, finish: () => resolve({status: 200, blob: () => new Blob(["film"])})
    })),
    setTimeout: fn => timer = fn, clearTimeout: () => { timer = null; }
  });
  return {
    video, status, requests,
    async select(t) {
      buttons.find(b => Number(b.dataset.at) === t).dispatchEvent(new Event("click"));
      await setImmediate();
    },
    stall() { timer?.(); },
    emit(name) { video.dispatchEvent(new Event(name)); }
  };
}

test("Soda: play alone does not hide buffering and normal playback costs no second request", async () => {
  const p = player();
  await p.select(15);
  assert.match(p.status.textContent, /00:15/);
  p.video.readyState = 4;
  p.emit("playing");
  p.stall();
  assert.equal(p.status.textContent, "");
  assert.equal(p.requests.length, 0);
});

test("Soda: a stalled range recovers at the correct time and restores speed after the cap pops", async () => {
  const p = player();
  await p.select(52);
  p.stall();
  assert.match(p.requests[0].url, /demo\.mp4\?full=1$/);
  p.requests[0].finish();
  await setImmediate();
  assert.equal(p.video.src, "blob:complete");
  assert.equal(p.video.currentTime, 52);
  assert.equal(p.video.playbackRate, 0.25);
  p.video.currentTime = 54.6;
  p.emit("timeupdate");
  assert.equal(p.video.playbackRate, 1);
});

for (const action of ["pause", "switch", "recover"]) {
  test("Soda: " + action + " cancels the pending download and ignores a late response", async () => {
    const p = player();
    await p.select(15);
    p.stall();
    if (action === "switch") await p.select(58);
    if (action === "pause") { p.video.paused = true; p.emit("pause"); }
    if (action === "recover") { p.video.readyState = 4; p.emit("playing"); }
    assert.equal(p.requests[0].signal.aborted, true);
    p.requests[0].finish();
    await setImmediate();
    assert.ok(p.video.src.endsWith("demo.mp4"));
    assert.equal(p.video.currentTime, action === "switch" ? 58 : 15);
    assert.equal(p.video.paused, action === "pause");
  });
}

test("Soda: respect data saver when byte ranges are supported", async () => {
  const p = player({saveData: true});
  await p.select(58);
  p.stall();
  assert.equal(p.requests.length, 0);
  assert.match(p.status.textContent, /00:58/);
});

test("Soda: local servers without range support still seek using the full video", async () => {
  const p = player({seekable: false});
  await p.select(58);
  assert.equal(p.requests.length, 1);
  p.requests[0].finish();
  await setImmediate();
  assert.equal(p.video.src, "blob:complete");
  assert.equal(p.video.currentTime, 58);
});
