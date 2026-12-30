// Read the same 20 validation verdicts shown in the static table.
const picker = document.querySelector(".scene-pick");
if (picker) {
  const rows = [...document.querySelectorAll("#scenes [data-scene]")];
  const groups = {both: [], primary: [], miss: []};
  for (const row of rows) {
    const [id, fingers, palm] = row.cells;
    const name = palm.classList.contains("yes") ? "both" : fingers.classList.contains("yes") ? "primary" : "miss";
    groups[name].push(id.textContent);
  }
  const labels = {
    both:"通过五指抬升检查，抬起前还建立过手掌和五指共同抓持的状态。",
    primary:"五指抓稳、无辅助抬升和保持都过关，额外的掌部抓持条件没过。",
    miss:"五指抬升检查也没通过。仅凭两栏结果，还分不出是接触、抬升高度还是保持时间出了问题。"
  };
  const buttons = picker.querySelectorAll("button");
  function show(name) {
    const ids = groups[name];
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.outcome === name));
    picker.querySelector("strong").textContent = ids.length + " / " + rows.length + " 个验证场景";
    picker.querySelector(".scene-read span").replaceChildren(...ids.map(id => {
      const link = document.createElement("a");
      link.href = "#episode_" + id;
      link.textContent = id;
      link.setAttribute("aria-label", "核对场景 " + id + " 的两项结果");
      return link;
    }));
    picker.querySelector(".scene-read p").textContent = labels[name];
  }
  for (const b of buttons) b.addEventListener("click", () => show(b.dataset.outcome));
  show("primary");
  picker.hidden = false;
}

const stages = document.querySelectorAll(".stages button");
for (const stage of stages) {
  stage.addEventListener("click", () => {
    for (const item of stages) item.setAttribute("aria-pressed", String(item === stage));
    for (const image of document.querySelectorAll(".camera img")) {
      image.src = "assets/soda/" + stage.dataset.frame + ".png";
      image.alt = stage.textContent.slice(3) + " · " + image.nextElementSibling.textContent + "视角";
    }
  });
}

// Each row in the expanded table has a permanent link, including when shared.
function showScene() {
  const id = location.hash.slice(1);
  if (!/^episode_\d{4}$/.test(id)) return;
  const row = document.getElementById(id);
  const details = row?.closest("details");
  if (!details) return;
  details.open = true;
  row.scrollIntoView({block:"center", behavior:"instant"});
}
addEventListener("hashchange",showScene);
document.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#episode_"]');
  if (link && link.hash === location.hash) {
    event.preventDefault();
    showScene();
  }
});
showScene();
