import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { BLOG_POSTS } from "../assets/js/blog-data.js";

const file = name => new URL("../" + name, import.meta.url);
const read = name => readFile(file(name), "utf8");
const lines = async name => (await read(name)).trim().split(/\r?\n/).slice(1);
// Only the summary tables use unquoted, comma-free values.
const table = async name => (await lines("assets/soda/" + name)).map(line => line.split(","));
const runExample = async (name, expression) =>
  runInNewContext(await read("assets/js/" + name) + "\n" + expression, {document: {querySelector: () => null}});

test("robotics articles match the headings and titles readers see in the index", async () => {
  const plain = text => text.replace(/<[^>]*>|[\s，]/g,"");
  for (const slug of ["pick-mastery-v1","libero","hand-sim2real","jaka","soda-real","soda-pi05"]) {
    const post = BLOG_POSTS.find(p => p.slug === slug);
    assert.equal(post.url, slug + ".html");
    const body = await read(post.url);
    assert.equal(body.match(/<title>(.*?)<\/title>/)[1], post.title + " · 余旺");
    assert.equal(plain(body.match(/<h1>(.*?)<\/h1>/s)[1]), plain(post.title));
    assert.match(body, /name="description" content="[^"]+"/);
  }
});

test("LIBERO keyframes, public command log and final predicates describe one C run", async () => {
  const root = "assets/libero/steps/";
  const page = await read("libero-tools.html");
  const placement = await read("libero-place.html");
  const moments = await runExample("bowl-replay.js", "bowlMoments");
  const steps = [...page.matchAll(/data-bowl-step="(\d+)"/g)].map(m=>m[1]);
  assert.deepEqual(steps, ["0","126","181","319","411","416","462","520"]);
  assert.deepEqual(Object.keys(moments), steps);
  // Read the four leading fields only. Later fields may contain quoted vectors.
  const rows = (await lines(root + "bowl-commands.csv")).map(s => s.split(",",4));
  assert.equal(rows.length, 18);
  assert.ok(rows.every(([run]) => run === "165ecde8f70e"));
  assert.deepEqual(["robot_view","robot_point","robot_act"].map(f=>rows.filter(r=>r[2]===f).length), [2,3,13]);
  assert.equal(rows.filter(r=>r[3]==="pick").length, 1);
  assert.ok(!rows.some(r=>r[3]==="place"));
  for (const step of steps.slice(0,-1)) {
    const action = moments[step][0].split(" ")[0];
    assert.ok(rows.some(([,s,fn,tool]) => s===step && (tool || fn)===action), "step " + step);
  }
  assert.match(moments[520][0], /in = true.*close = false/);
  const retry = (await read("libero-retry.html")).split('id="libero_10-3"')[1].split("</details>")[0];
  const formal = (await read("libero-video.html")).split('id="libero_10-3"')[1].split("</details>")[0];
  assert.match(retry,/第 4 次\s+成功 · 444 步/);
  assert.match(formal,/507 控制步/);
  assert.match(page,/<strong>444 步<\/strong>[^]*?<strong>507 步<\/strong>[^]*?<strong>520 步<\/strong>/);
  const assets = [...steps.map(s => "bowl-" + s), "can-before-46", "can-after-69"];
  const frames = [];
  for (const prefix of assets) {
    for (const camera of ["scene","wrist"]) {
      const path = root + prefix + "-" + camera + ".png";
      const data = await readFile(file(path));
      assert.equal(data.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
      assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[256,256],path);
      assert.ok(frames.every(frame=>!frame.equals(data)), "repeated frame " + path);
      frames.push(data);
      if (prefix.startsWith("can-")) assert.ok(placement.includes(path));
    }
  }
});

test("Sol notes pair translations with the 15 original observations and link the five mug attempts", async () => {
  const notes = await read("libero-retry.html");
  const pairs = [...notes.matchAll(/<p>([\u4e00-\u9fff][^<]*)<\/p><p class="raw-observation" lang="en">([A-Za-z][^<]+)<\/p>/g)];
  assert.equal(pairs.length, 15);
  const guide = [...notes.matchAll(/href="#mug-(\d+)"/g)].map(m=>Number(m[1]));
  assert.deepEqual(guide,[9,17,20,23,25]);
  const task = notes.split('id="libero_10-9"')[1].split("</details>")[0];
  for (const n of guide) {
    const row = task.split('id="mug-' + n + '"')[1];
    assert.ok(row.startsWith("><strong>第 " + n + " 次"));
    assert.ok(row.split("</strong>")[0].includes(n===25 ? "成功" : "失败"));
  }
});

test("P3 thumb plot covers all integer readings and reproduces the inverse examples", async () => {
  const page = await read("hand-02-curves.html");
  const angles = JSON.parse(page.match(/const data=(\[.*?\]),el=id=>/s)[1]);
  assert.equal(angles.length, 84);
  for (const row of angles) {
    assert.equal(row.length, 91);
    assert.ok(row.every(([mcp,ip]) => mcp >= 0 && mcp <= 25.5 && ip >= -62 && ip <= 0));
  }
  for (const [j1, at30, j3, nearest] of [
    [7,[12.21,-19.78],29,[12.03,-18.28]],
    [79,[1.40,-27.30],62,[11.99,-46.83]]
  ]) {
    const row = angles[j1-7];
    const round = pair => pair.map(v=>Number(v.toFixed(2)));
    assert.deepEqual(round(row[30]), at30);
    const errors = row.map(([mcp])=>Math.abs(mcp-12));
    assert.equal(errors.indexOf(Math.min(...errors)), j3);
    assert.deepEqual(round(row[j3]), nearest);
  }
});

test("JAKA notes distinguish the illustrative window and the active solver branch", async () => {
  const article = await read("jaka.html");
  const workflow = await read("codex-claude.html");
  assert.match(article, /3 × 3.*半径 5 像素.*11 × 11/);
  assert.match(article, /离它最近的实测点/);
  assert.match(article, /固定值.*预抓/);
  for (const page of [article,workflow]) {
    assert.match(page, /先等 2 秒.*6 秒/);
  }
  assert.ok(workflow.includes('href="jaka.html#grasp"'));
});

test("the pickup cut and the demo handoff are separate from the training split", async () => {
  const demo = await read("soda-real.html");
  const pickup = await read("soda-pi05.html");
  assert.match(demo, /480 条训练、20 条验证/);
  assert.doesNotMatch(demo, /用 500 条示范训练/);
  assert.match(pickup, /500 条里.*训练.*480 条/);
  assert.match(pickup, /15\/20.*8\/20/);
  assert.match(demo, /另一趟记录/);
  assert.match(await read("soda-retreat.html"), /试算.*14 毫米/);
});

test("both tool groups put the bowl inside and both live placement runs registered contact", async () => {
  assert.match(await read("libero-tools.html"), /B 和 C 都把碗放进去了，也都没能关上抽屉/);
  const placement = await read("libero-place.html");
  assert.match(placement, /105 步.*120 步.*左指碰过篮子，右指碰过柜体/);
  assert.match(placement, /过程审查都还是待定/);
});

test("JAKA example takes median inside the mask and rejects missing depth", async () => {
  for (const [mode,count,expected] of [["center",8,611],["patch",12,624.5],["none",0,null]]) {
    const out = await runExample("jaka-depth.js", 'depthExample("' + mode + '")');
    assert.equal(out.cells.length, 49);
    assert.equal(out.picked.length, count);
    assert.ok(out.picked.every(p=>p.inside && p.value>0 && (out.fallback || p.near)));
    assert.equal(out.median,expected);
  }
});

test("JAKA timeline images carry the same time as their player buttons", async () => {
  const page = await read("jaka.html");
  const cues = [...page.matchAll(/data-t="(\d+)"[^>]*><time>(\d+):(\d+)<\/time>.*?<img src="([^"]+)"/g)];
  assert.equal(cues.length, 4);
  for (const [,t,m,s,path] of cues) {
    assert.equal(+t, Number(m)*60 + Number(s));
    assert.equal(path, "assets/jaka/cue-" + t + ".webp");
    const data = await readFile(file(path));
    assert.equal(data.toString("ascii",8,12),"WEBP");
  }
});

test("JAKA slow seek offers a full-file retry only when the same cue is chosen again", async () => {
  const ui = {textContent:""};
  const buttons = [0,6,9,42].map(n=>({
    dataset:{t:String(n)},
    addEventListener(type,fn) { this[type]=fn; },
    setAttribute(name,value) { this[name]=value; },
    querySelector: tag=>({textContent:tag==="time" ? "00:"+String(n).padStart(2,"0") : "片段"})
  }));
  const bar = {getBoundingClientRect:()=>({bottom:40})};
  const controls = {querySelectorAll:()=>buttons, getBoundingClientRect:()=>({bottom:500})};
  const film = {
    src:"https://example.test/lab.mp4", readyState:1, currentTime:0,
    getBoundingClientRect:()=>({top:70}), seekable:{length:1,end:()=>59},
    addEventListener() {},
    async play() { if (this.src.startsWith("blob:")) this.readyState=4; }
  };
  const demo = {querySelector:s=>({video:film,".cues":controls,"#film-status":ui})[s]};
  const requests=[];
  let timeout;
  runInNewContext(await read("assets/js/jaka.js"),{
    document:{querySelector:s=>s==="#demo"?demo:bar},window:{addEventListener(){}},
    URL:class extends URL { static createObjectURL(){ return "blob:cached"; } },
    innerHeight:700, setTimeout(fn){timeout=fn;return fn;},clearTimeout(fn){if(fn===timeout)timeout=null;},
    fetch:async url=>{ requests.push(url);return {status:200,blob:async()=>({})}; }
  });
  await buttons[1].click();
  timeout();
  assert.match(ui.textContent,/00:06.*19 MB/);
  await buttons[3].click();
  assert.equal(film.currentTime,42);
  assert.match(ui.textContent,/00:42/);
  timeout();
  assert.equal(requests.length,0);
  await buttons[3].click();
  assert.deepEqual(requests,["https://example.test/lab.mp4?full=1"]);
  assert.equal(film.src,"blob:cached");
  assert.equal(film.currentTime,42);
  assert.equal(ui.textContent,"");
  await buttons[2].click();
  assert.equal(requests.length,1);
  assert.equal(film.currentTime,9);
});

test("pi0.5 scene IDs and verdicts reproduce the validation CSV without the 32 training cases", async () => {
  const records = await table("pickup_joint42.csv");
  const training = records.filter(r=>r[0]==="train");
  const valid = records.filter(r=>r[0]==="validation");
  assert.equal(records.length,52);
  assert.equal(new Set(records.map(r=>r[1])).size,52);
  assert.equal(training.length,32);
  assert.equal(valid.length,20);
  const html = await read("soda-pi05.html");
  const displayed = [...html.matchAll(/<tr data-scene="([^"]+)" id="\1"><td>(\d+)<\/td><td class="(yes|miss)">(.*?)<\/td><td class="(yes|miss)">(.*?)<\/td><\/tr>/g)]
    .map(([,id,short,first,a,second,b])=>{
      assert.equal(id,"episode_"+short);
      const bit=(cls,text)=>{
        assert.equal(text,cls==="yes" ? "通过" : "未通过");
        return cls==="yes" ? "1" : "0";
      };
      return ["validation",id,bit(first,a),bit(second,b)];
    });
  assert.deepEqual(displayed, valid);
  assert.deepEqual(["11","10","00"].map(key=>valid.filter(r=>r[2]+r[3]===key).length),[8,7,5]);
});

test("P7 chart partitions only the 27 failed runs following confirmed opening", async () => {
  const counts = await table("stage-counts.csv");
  const opened = counts.filter(r=>r[0]==="succeeded");
  const sum = rows=>rows.reduce((n,row)=>n+Number(row.at(-1)),0);
  assert.equal(sum(counts),214);
  assert.equal(sum(opened),33);
  const failed = sum(opened.filter(r=>r[1]==="failed"));
  const stops = await table("p7-breakdown.csv");
  assert.equal(failed,27);
  assert.equal(sum(stops),failed);
  const html=await read("soda-handover.html");
  const bars=[...html.matchAll(/<dt>([^<]+)<\/dt><dd><span style="width:([\d.]+)%"><\/span>(\d+) 次<\/dd>/g)];
  assert.deepEqual(bars.map(([,label,,n])=>[label,n]),stops);
  const largest=Math.max(...stops.map(r=>Number(r[1])));
  for(const [,,pct,n] of bars) assert.ok(Math.abs(n/largest*100-pct)<0.001);
});

test("Soda clock uses the logged run rather than the demonstration video", async () => {
  const events = await table("nov19-events.csv");
  assert.equal(events.length,14);
  assert.ok(events.every((e,i)=>!i || Number(e[2])>Number(events[i-1][2])));
  const at=Object.fromEntries(events.map(([name,,seconds])=>[name,seconds]));
  const steps=["p1_grasp","p3_localize","p3_open_cap","p7_plan_handover","p7_handover_release"];
  const timeline=(await read("soda-real.html")).match(/<ol class="run-steps">([\s\S]+?)<\/ol>/)[1];
  assert.deepEqual([...timeline.matchAll(/<time>([\d.]+) 秒<\/time>/g)].map(m=>m[1]),steps.map(s=>at[s]));
  assert.equal(Math.round((at.p7_handover_release-at.p3_open_cap)*100),3611);
});
