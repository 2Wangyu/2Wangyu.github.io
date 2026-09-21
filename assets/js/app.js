import { PROFILE, PROJECTS } from "./data.js";
import { BLOG_POSTS } from "./blog-data.js";
import { loadLocalPosts, mergePosts } from "./blog-store.js";
import { createBlogCard } from "./blog.js";
import { mountAmbient } from "./ambient.js";

const intro = document.querySelector("#intro");
const enterButton = document.querySelector("#enter-site");
const siteShell = document.querySelector("#site-shell");
const mainContent = document.querySelector("#main-content");
const profileIntro = document.querySelector("#profile-intro");
const canvas = document.querySelector("#ambient-canvas");
const projectsGrid = document.querySelector("#projects-grid");
const latestBlog = document.querySelector("#latest-blog");

profileIntro.textContent = `${PROFILE.name} · ${PROFILE.role}。${PROFILE.intro}`;
const stopAmbient = mountAmbient(canvas);

function element(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderProjects(projects, container) {
  for (const project of projects) {
    const link = element("a", "project-card");
    link.href = `project.html?id=${encodeURIComponent(project.slug)}`;
    link.style.setProperty("--project-accent", project.accent);
    link.setAttribute("aria-label", `查看项目：${project.title}`);

    const top = element("div", "project-card__top");
    top.append(
      element("span", "project-card__index", project.index),
      element("span", "project-card__category", project.category),
    );

    const visual = element("div", "project-card__visual");
    visual.setAttribute("aria-hidden", "true");
    visual.append(
      element("span", "project-card__signal", "PROJECT SIGNAL"),
      element("span", "project-card__glyph", project.index),
    );

    const copy = element("div", "project-card__copy");
    copy.append(
      element("h3", "", project.title),
      element("p", "", project.summary),
    );

    const tags = element("ul", "project-card__tags");
    tags.setAttribute("aria-label", "项目标签");
    for (const tag of project.tags) tags.append(element("li", "", tag));

    const arrow = element("span", "project-card__arrow", "↗");
    arrow.setAttribute("aria-hidden", "true");
    link.append(top, visual, copy, tags, arrow);
    container.append(link);
  }
}

renderProjects(PROJECTS, projectsGrid);

for (const [index, post] of mergePosts(BLOG_POSTS, loadLocalPosts()).slice(0, 3).entries()) {
  latestBlog.append(createBlogCard(post, index));
}

function enterSite() {
  document.body.classList.add("is-entered");
  siteShell.setAttribute("aria-hidden", "false");
  intro.setAttribute("aria-hidden", "true");
  window.setTimeout(() => {
    mainContent.focus({ preventScroll: true });
    stopAmbient();
  }, document.documentElement.classList.contains("reduce-motion") ? 0 : 900);
}

enterButton.addEventListener("click", enterSite);

if (location.hash) {
  enterSite();
}
