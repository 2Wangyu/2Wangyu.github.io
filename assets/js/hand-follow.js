(() => {
  const video = document.querySelector("#p2-player");
  const group = document.querySelector(".hand-cues");
  if (!video || !group) return;
  const status = document.querySelector(".p2-status");
  const buttons = [...group.querySelectorAll("button")];
  let request = 0;
  function sync() {
    const now = Math.floor(video.currentTime);
    for (const button of buttons) {
      const active = now === Number(button.dataset.p2);
      button.setAttribute("aria-pressed",String(active));
    }
  }
  video.addEventListener("timeupdate", sync);
  video.addEventListener("seeked", () => { status.textContent = ""; sync(); });
  video.addEventListener("error", () => { status.textContent = "视频未能加载，可用下方链接单独打开。"; });
  for (const button of buttons) button.addEventListener("click",async () => {
    const ticket = ++request;
    const target = Number(button.dataset.p2);
    if (video.readyState < 1) video.load();
    video.currentTime = target;
    status.textContent = "正在定位到 " + button.textContent.slice(0,5);
    try {
      await video.play();
      if (ticket === request) status.textContent = "";
    } catch {
      if (ticket === request) status.textContent = "请点击视频继续播放，或单独打开原片。";
    }
    const box = video.getBoundingClientRect();
    if (box.top < 110 || box.bottom > innerHeight) video.scrollIntoView({block:"start"});
  });
  group.hidden = false;
})();
