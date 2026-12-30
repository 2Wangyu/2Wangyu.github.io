// Every scope and all eight chapters remain readable without JavaScript.
function wireBoard(board) {
  const options = [...board.querySelectorAll("button[data-mode]")];
  const notes = [...board.querySelectorAll("[data-note]")];
  const show = mode => {
    board.dataset.scope = mode;
    for (const option of options) {
      option.setAttribute("aria-pressed", String(option.dataset.mode === mode));
    }
    for (const note of notes) note.hidden = note.dataset.note !== mode;
  };
  for (const option of options) {
    option.addEventListener("click", () => show(option.dataset.mode));
  }
  show(board.dataset.scope);
  board.querySelector(".switch").hidden = false;
}

function wireContents(rail) {
  const links = [...rail.querySelectorAll('nav a[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const mark = () => {
    const threshold = Math.min(innerHeight * .35, 240);
    let active = 0;
    for (const [i, section] of sections.entries()) {
      if (section.getBoundingClientRect().top <= threshold) active = i;
    }
    for (const [i, link] of links.entries()) {
      if (active === i) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };
  if (sections.some(section => !section)) return;
  addEventListener("scroll", mark, { passive:true });
  addEventListener("resize", mark);
  addEventListener("pageshow", mark);
  mark();
}

document.querySelectorAll(".board").forEach(wireBoard);
document.querySelectorAll(".rail").forEach(wireContents);
