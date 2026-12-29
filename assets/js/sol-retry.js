// Keep the source text readable without JavaScript. Add one native disclosure per translation.
for (const original of document.querySelectorAll(".raw-observation")) {
  const details = document.createElement("details");
  const label = document.createElement("summary");
  details.className = "original-log";
  label.textContent = "英文观察原文";
  original.before(details);
  details.append(label, original);
}

// A shared fragment may target an attempt inside an initially collapsed task.
function openAttempt() {
  const attempt = document.getElementById(location.hash.slice(1));
  if (!attempt?.matches(".attempt")) return;
  const task = attempt.closest("details.entry");
  if (!task || task.hidden) return;
  task.open = true;
  attempt.scrollIntoView({block:"start", behavior:"instant"});
}
openAttempt();
addEventListener("hashchange", openAttempt);
