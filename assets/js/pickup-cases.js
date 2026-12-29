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
    picker.querySelector(".scene-read span").textContent = ids.join("　");
    picker.querySelector(".scene-read p").textContent = labels[name];
  }
  for (const b of buttons) b.addEventListener("click", () => show(b.dataset.outcome));
  show("primary");
  picker.hidden = false;
}
