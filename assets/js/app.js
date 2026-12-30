import { BLOG_POSTS, isArticlePage, setPostTitle } from "./blog-data.js?v=ruareview1230";
import { loadLocalPosts, mergePosts } from "./blog-store.js?v=rn1230a";

// A short title list on the home page, full cards and search in the archive.
function listNotes() {
  let local = [];
  try {
    local = loadLocalPosts().filter(post => post?.slug && post.title && post.date);
  } catch {
    // Some private browsing settings block access to localStorage altogether.
  }
  const posts = mergePosts(BLOG_POSTS, local);
  const rows = posts.map(post => {
    const external = /^https?:/.test(post.url ?? "");
    const row = document.createElement("a");
    row.className = "post-line";
    row.href = external || isArticlePage(post.url)
      ? post.url
      : "blog-post.html?id=" + encodeURIComponent(post.slug);

    const date = document.createElement("time");
    date.dateTime = post.date;
    date.textContent = String(post.date).replaceAll("-", ".");
    const heading = document.createElement("h3");
    setPostTitle(heading, post);
    if (post.episodes) {
      const series = document.createElement("span");
      series.className = "source";
      series.textContent = post.episodes + " 篇连载";
      heading.append(series);
    }
    if (external) {
      row.target = "_blank";
      row.rel = "noreferrer";
      const source = document.createElement("span");
      source.className = "source";
      source.textContent = new URL(row.href).hostname === "juejin.cn" ? "掘金 ↗" : "站外 ↗";
      heading.append(source);
    }
    row.append(date, heading);
    return row;
  });
  document.querySelector("#latest-blog").replaceChildren(...rows);
}

export function visibleSection(sections, barBottom, atEnd, hash) {
  const chosen = sections.findIndex(section => "#" + section.id === hash);
  if (atEnd) {
    // The blog and contact anchors can share the same final scroll position.
    if (chosen >= 0 && sections[chosen].top >= barBottom - 2) return chosen;
    return sections.length - 1;
  }
  let current = -1;
  sections.forEach(({ top }, i) => {
    if (top <= barBottom + 28) current = i;
  });
  return current;
}

// Keep a selected heading pinned only while it is at its landing position.
// Once the reader scrolls on, the visible paragraph or card takes priority.
export function pinnedAnchor(top, barBottom, atEnd) {
  return top >= barBottom - 2 && (atEnd || top <= barBottom + 34);
}

function readingMark(barBottom, atEnd) {
  if (window.scrollY < 2) return null;
  const target = document.querySelector(":target");
  if (target && pinnedAnchor(target.getBoundingClientRect().top, barBottom, atEnd)) {
    return { node: target, pinned: true };
  }
  // A line of white space can sit immediately under the header. In that case
  // keep the next readable row in view, rather than its parent section.
  for (const gap of [36, 64, 98]) {
    const node = document.elementFromPoint(window.innerWidth * .4, barBottom + gap)?.closest(
      ".project-row, .research-item, .section-head, .resume-profile, .cv-heading, .scores, " +
      ".cv-block h3, .cv-block h5, .cv-block li, .cv-block p, .case-notes a, .post-line, #contact"
    );
    if (!node) continue;
    const rect = node.getBoundingClientRect();
    const offset = rect.top - barBottom;
    return { node, gap: Math.max(0, offset), progress: Math.max(0, -offset / rect.height) };
  }
  return null;
}

function realign(mark, barBottom) {
  if (document.fullscreenElement || window.matchMedia("print").matches) return;
  const film = document.querySelector("#demo-film");
  if (!film.paused && !document.pictureInPictureElement) {
    const rect = film.getBoundingClientRect();
    if (rect.top < barBottom || rect.bottom > window.innerHeight) {
      film.scrollIntoView({ block: "center", behavior: "instant" });
    }
  } else if (mark?.pinned) {
    mark.node.scrollIntoView({ block: "start", behavior: "instant" });
  } else if (mark) {
    const rect = mark.node.getBoundingClientRect();
    const delta = rect.top + rect.height * mark.progress - barBottom - mark.gap;
    if (rect.height && Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: "instant" });
  }
}

function trackReading() {
  const bar = document.querySelector(".bar");
  const links = Array.from(bar.querySelectorAll("nav a"));
  const sections = links.map(link => document.querySelector(link.hash));
  let queued = false;
  let width = window.innerWidth;
  let hash = location.hash;
  let mark = null;
  function update() {
    queued = false;
    const barBottom = bar.getBoundingClientRect().bottom;
    // Ignore height-only changes caused by a phone's address bar or keyboard.
    if (width !== window.innerWidth && hash === location.hash) realign(mark, barBottom);
    width = window.innerWidth;
    hash = location.hash;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    mark = readingMark(barBottom, atEnd);
    const positions = sections.map(section => ({ id: section.id, top: section.getBoundingClientRect().top }));
    const current = visibleSection(positions, barBottom, atEnd, location.hash);
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("hashchange", queue);
  window.addEventListener("pageshow", queue);
  update();
}

function initFilm() {
  const video = document.querySelector("#demo-film");
  const play = document.querySelector(".demo-play");
  const cue = document.querySelector(".demo-cue");
  const message = document.querySelector(".demo-message");
  function fallback() {
    play.hidden = cue.hidden = true;
    video.controls = true;
    message.hidden = false;
  }

  if (video.error) return fallback();
  // With scripting disabled the native player is still usable.
  video.controls = false;
  play.hidden = cue.hidden = false;
  async function start(offset) {
    play.hidden = true;
    video.controls = true;
    video.focus({ preventScroll: true });
    const bounds = video.getBoundingClientRect();
    const top = document.querySelector(".bar").getBoundingClientRect().bottom;
    if (bounds.top < top || bounds.bottom > innerHeight) {
      video.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
    try {
      // Before metadata arrives, currentTime sets the initial playback position.
      // Keeping play() in this click handler preserves the user gesture on iOS.
      if (offset !== undefined) video.currentTime = offset;
      await video.play();
    } catch (error) {
      if (error.name !== "AbortError") fallback();
    }
  }
  play.addEventListener("click", () => start());
  cue.addEventListener("click", () => start(Number(cue.dataset.start)));
  video.addEventListener("error", fallback);
  video.addEventListener("playing", () => { message.hidden = true; });
  window.addEventListener("pagehide", () => video.pause());
  if ("IntersectionObserver" in window) {
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting || video.paused || document.pictureInPictureElement || document.fullscreenElement) return;
      const current = video.getBoundingClientRect();
      if (current.bottom <= 0 || current.top >= window.innerHeight) video.pause();
    });
    visibility.observe(video);
  }
}

function initPrint() {
  const button = document.querySelector("#print");
  const tip = document.querySelector(".print-tip");
  button.hidden = false;
  window.addEventListener("beforeprint", () => { tip.hidden = true; });
  button.addEventListener("click", () => {
    try {
      window.print();
    } catch {
      tip.hidden = false;
    }
  });
}

let clearNotice;
function copyAction(button, value, success) {
  const notice = document.querySelector(".copy-notice");
  button.hidden = false;
  button.addEventListener("click", async () => {
    clearTimeout(clearNotice);
    notice.replaceChildren();
    try {
      await navigator.clipboard.writeText(value);
      notice.textContent = success;
      clearNotice = setTimeout(() => notice.replaceChildren(), 2200);
    } catch {
      const field = document.createElement("input");
      field.readOnly = true;
      field.value = value;
      field.setAttribute("aria-label", "请手动复制");
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "关闭";
      const dismiss = () => { notice.replaceChildren(); button.focus(); };
      close.addEventListener("click", dismiss);
      field.addEventListener("keydown", event => { if (event.key === "Escape") dismiss(); });
      notice.append("请手动复制", field, close);
      field.focus();
      field.select();
    }
  });
}

if (typeof document !== "undefined") {
  initFilm();
  initPrint();
  copyAction(document.querySelector("#copy"), document.querySelector(".email-line a").getAttribute("href").slice(7), "邮箱已复制");
  copyAction(document.querySelector("#share"), new URL("./#resume", location.href).href, "简历链接已复制");
  listNotes();
  trackReading();
}
