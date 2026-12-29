// Illustrative 7 × 7 millimetre readings. The mask, not the depth, distinguishes tabletop from fruit.
const depthMap = [
  [695,694,695,693,697,693,697],
  [694,695,624,620,625,695,694],
  [695,622,611,609,614,628,695],
  [695,620,608,605,610,624,694],
  [695,626,613,611,612,626,693],
  [695,695,626,622,627,694,695],
  [695,695,694,693,695,696,695]
];

function depthExample(mode) {
  const cells = depthMap.flatMap((row,y) => row.map((value,x) => {
    const inside = (x-3)**2 + (y-3)**2 <= 5;
    const near = Math.abs(x-3)<=1 && Math.abs(y-3)<=1;
    const missing = inside && (mode === "none" || (mode === "patch" && near) || (x===3 && y===3));
    return { inside, near, value:missing ? 0 : value };
  }));
  const valid = cells.filter(p => p.inside && p.value > 0 && Number.isFinite(p.value));
  const patch = valid.filter(p => p.near);
  const picked = patch.length ? patch : valid;
  const sorted = picked.map(p => p.value).sort((a,b) => a-b);
  const mid = Math.floor(sorted.length / 2);
  const median = !sorted.length ? null : sorted.length % 2 ? sorted[mid] : (sorted[mid-1] + sorted[mid])/2;
  return {cells, picked, median, fallback: !patch.length};
}

const lab = document.querySelector("[data-depth]");
if (lab) {
  const buttons = lab.querySelectorAll("[data-mode]");
  const grid = lab.querySelector(".depth-map");
  function draw(mode) {
    const {cells,picked,median,fallback} = depthExample(mode);
    const result = median === null ? "没有可用深度" : "中位数 " + median + " mm";
    const note = median === null ? "目标没有有效读数，返回错误。灰色的桌面始终不参与计算。" :
      (fallback ? "扩大到整个轮廓" : "只看中心方框") + "，用深绿色的 " + picked.length + " 个读数计算。";
    grid.replaceChildren(...cells.map(p => {
      const el = document.createElement("span");
      el.textContent = p.value || "·";
      if (picked.includes(p)) el.className = "picked";
      else if (p.inside) el.className = "inside";
      return el;
    }));
    grid.setAttribute("aria-label", "7 × 7 示意深度图。" + result + "。" + note);
    lab.querySelector(".depth-read strong").textContent = result;
    lab.querySelector(".depth-read span").textContent = note;
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode===mode)));
  }
  buttons.forEach(b => b.addEventListener("click", () => draw(b.dataset.mode)));
  draw("center");
  lab.querySelector(".depth-modes").hidden = false;
  lab.classList.add("is-ready");
}
