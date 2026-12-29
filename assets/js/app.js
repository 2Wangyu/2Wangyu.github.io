import { BLOG_POSTS } from "./blog-data.js?v=soda4";
import { loadLocalPosts, mergePosts } from "./blog-store.js?v=1214f";
import { renderTimeline } from "./blog.js?v=soda4";

const latest = document.querySelector("#latest-blog");
renderTimeline(latest, mergePosts(BLOG_POSTS, loadLocalPosts()));
document.querySelector("#print").addEventListener("click", () => window.print());
const links = [...document.querySelectorAll(".bar nav a")];
const sections = links.map(link => document.querySelector(link.hash));
function highlight() {
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const current = bottom ? sections.length-1 : sections.findLastIndex(s => s.getBoundingClientRect().top <= 140);
  links.forEach((link,i) => {
    if (i === current) link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  });
}
let queued = false;
function scheduleHighlight() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { highlight(); queued = false; });
}
window.addEventListener("scroll", scheduleHighlight, { passive: true });
window.addEventListener("resize", scheduleHighlight);
const copy = document.querySelector("#copy");
let resetLabel;
copy.addEventListener("click", async () => {
  const email = document.querySelector('#contact a[href^="mailto:"]');
  clearTimeout(resetLabel);
  try {
    await navigator.clipboard.writeText(email.getAttribute("href").slice(7));
    copy.textContent = "邮箱已复制";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.textContent = "请手动复制";
  }
  resetLabel = setTimeout(() => { copy.textContent = "复制邮箱"; }, 2500);
});
highlight();
