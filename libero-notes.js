const entries = [...document.querySelectorAll(".entry")];
const query = document.querySelector("input");
const [suite, verdict] = document.querySelectorAll("select");
const out = document.querySelector("output");
const options = [...document.querySelectorAll("input,select")];
function filter(){
  const term = (query?.value.trim().toLowerCase() || "").replace(/(spatial|goal|object|10|90)\s*\/\s*(\d+)/g, "$1-$2");
  let count=0;
  for(const el of entries){
    el.hidden = !el.textContent.toLowerCase().includes(term)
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
  player.addEventListener("play",()=>document.querySelectorAll("video").forEach(v=>{if(v!==player)v.pause()}));
}
function jump(){
 const target=document.getElementById(location.hash.slice(1));
 if(!target || target.tagName!=="DETAILS") return;
 options.forEach(input=>input.value="");
 filter();
 target.open=true;
 target.scrollIntoView({block:"start"});
}
addEventListener("hashchange",jump);
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener("click",()=>{if(a.hash===location.hash)jump()}));
filter();
jump();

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
