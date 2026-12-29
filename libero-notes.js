const entries = [...document.querySelectorAll(".entry")];
const query = document.querySelector("input");
const [suite, verdict] = document.querySelectorAll("select");
const out = document.querySelector("output");
const options = [...document.querySelectorAll("input,select")];
// A fully specified task number should never match a longer number by prefix.
function taskId(term) {
  const match = /^(?:libero[\s_-]*)?(spatial|goal|object|long|10|90)[\s/_-]+(\d+)$/.exec(term);
  if (!match) return "";
  const suiteId = match[1] === "long" ? "10" : match[1];
  return "libero_" + suiteId + "-" + Number(match[2]);
}
function filter(){
  const term = query?.value.trim().toLowerCase() || "";
  const id = taskId(term);
  let count=0;
  for(const el of entries){
    const matches = id ? el.id === id : el.textContent.toLowerCase().includes(term);
    el.hidden = !matches
      || !!(suite?.value && suite.value!==el.dataset.suite)
      || !!(verdict?.value && verdict.value!==el.dataset.verdict);
    if(!el.hidden) count++;
    else el.open=false;
  }
  document.querySelectorAll(".group").forEach(g=>g.hidden=!g.querySelector(".entry:not([hidden])"));
  if(out) out.textContent=count ? count+" / "+entries.length+" 项" : "没有匹配的任务";
}
for(const input of options) input.addEventListener("input",filter);
for(const el of entries){
  const player=el.querySelector("video");
  if(!player) continue;
  el.addEventListener("toggle",()=>{
    if(el.open) player.preload="auto";
    else player.pause();
  });
  player.addEventListener("play", () => {
    document.querySelectorAll("video").forEach(v => { if (v !== player) v.pause(); });
    const box = player.getBoundingClientRect();
    if (box.top < document.querySelector(".chapters").getBoundingClientRect().bottom || box.bottom > innerHeight) {
      player.scrollIntoView({block:"nearest", behavior:"instant"});
    }
  });
}
function showTask(target) {
  // On a short landscape screen the task description alone can fill the viewport.
  const video = target.querySelector("video");
  const focus = video && matchMedia("(max-height:550px) and (orientation:landscape)").matches ? video : target;
  focus.scrollIntoView({block:"start", behavior:"instant"});
}
function jump() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || target.tagName !== "DETAILS") return;
  options.forEach(input => input.value = "");
  filter();
  target.open = true;
  showTask(target);
}
addEventListener("hashchange", jump);
// A second click on the same fragment does not emit hashchange. Prevent the
// subsequent native scroll to the summary from undoing the video alignment.
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", event => {
  if (!a.hash || a.hash !== location.hash || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (document.getElementById(a.hash.slice(1))?.tagName !== "DETAILS") return;
  event.preventDefault();
  jump();
}));

// Save the source entry only when following a link to another page. The data
// belongs to that history entry, so a fresh visit or a shared URL stays clean.
const readingLinks = [...document.querySelectorAll("main a[href]")];
readingLinks.forEach((link, index) => {
  if (link.origin !== location.origin || link.pathname === location.pathname) return;
  link.addEventListener("click", event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const view = {
      url: location.href, index, destination: link.href,
      filters: options.map(el => el.value),
      expanded: [...document.querySelectorAll("details[id][open]")].map(el => el.id)
    };
    history.replaceState({...history.state, liberoView: view}, "");
  });
});

function restoreView() {
  const saved = history.state?.liberoView;
  const source = saved && readingLinks[saved.index];
  if (!source || saved.url !== location.href || saved.destination !== source.href) return false;
  options.forEach((el, i) => { el.value = saved.filters[i] ?? ""; });
  filter();
  for (const item of document.querySelectorAll("details[id]")) {
    item.open = !item.hidden && saved.expanded.includes(item.id);
  }
  const entry = source.closest(".entry");
  (entry || source).scrollIntoView({block: entry ? "start" : "center", behavior: "instant"});
  const state = {...history.state};
  delete state.liberoView;
  history.replaceState(state, "");
  return true;
}

// Form values can be restored by the browser after the initial script runs.
// Wait for that restoration before recomputing counts and the return position.
filter();
if (!history.state?.liberoView) jump();
addEventListener("pageshow", event => requestAnimationFrame(() => {
  if (restoreView()) return;
  filter();
  // A fresh document can receive a native fragment scroll after the script ran.
  const task = document.getElementById(location.hash.slice(1));
  if (!event.persisted && task?.open && task.querySelector("video")) showTask(task);
}));

const stages = {
  0: "壶在桌上，炉面还没有亮。先看清炉灶、壶柄和旋钮的相对位置。",
  98: "炉面亮起红圈，夹爪离开旋钮。接下来要去桌面上找壶柄。",
  154: "夹爪到达壶柄附近。固定相机能看到整只壶，腕部相机更适合观察指尖附近。",
  286: "从上方看，壶已经挡住了大半个炉面。换到固定相机，还能看到壶底和红圈的位置。",
  299: "夹爪撤开，摩卡壶仍直立在发亮的炉面上。这个回合官方判定和过程审查都通过了。"
};
const stageButtons = document.querySelectorAll("[data-step]");
for(const button of stageButtons) button.addEventListener("click", () => {
  const step = button.dataset.step;
  for(const other of stageButtons) other.setAttribute("aria-pressed", String(button === other));
  for(const [id,cam,label] of [["scene","agentview","固定相机"],["wrist","robot0_eye_in_hand","腕部相机"]]){
    const image=document.getElementById(id);
    image.src="assets/libero/frames/moka-"+cam+"-"+step+".png";
    image.alt=label+"，第 "+step+" 步";
  }
  document.querySelector(".observation").textContent="第 "+step+" 步 · "+stages[step];
});
const topLink=document.createElement("a");
topLink.className="to-top";
topLink.href="#";
topLink.setAttribute("aria-label","回到顶部");
topLink.textContent="↑";
document.body.append(topLink);
function updateTop(){topLink.hidden=scrollY<innerHeight;}
updateTop();
addEventListener("scroll",updateTop,{passive:true});
