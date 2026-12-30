// Keep shared bookmarks useful after an article is split. The visible :target link
// is also a fallback for readers who turn off JavaScript.
(() => {
  function followOldLink() {
    const id = location.hash.slice(1);
    if (!id) return;
    const old = document.getElementById(id);
    if (old?.matches("a[data-moved]") && old.origin === location.origin) {
      location.replace(old.href);
    }
  }
  function reveal() {
    followOldLink();
    const target = document.querySelector("details:target:not(.entry)");
    if (target) target.open = true;
  }
  reveal();
  addEventListener("hashchange", reveal);

  const nav = document.querySelector(".rn-toc");
  if (!nav) return;
  const sections = [...nav.querySelectorAll('a[href^="#"]')]
    .map(link => [link, document.getElementById(link.hash.slice(1))])
    .filter(([, section]) => section);
  let frame, current;
  function update() {
    frame = null;
    const edge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 90;
    const visible = sections.filter(([, section]) => section.getBoundingClientRect().top <= edge + 32);
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const active = (atEnd ? sections : visible).at(-1)?.[0];
    if (current === active) return;
    current?.removeAttribute("aria-current");
    current = active;
    current?.setAttribute("aria-current", "location");
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  for (const type of ["scroll", "resize", "pageshow", "load"]) addEventListener(type, queue, {passive:true});
  if ("ResizeObserver" in window) new ResizeObserver(queue).observe(document.querySelector(".rn-copy"));
  queue();
})();
