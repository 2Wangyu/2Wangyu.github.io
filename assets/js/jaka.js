(() => {
  const demo = document.querySelector("#demo");
  const film = demo.querySelector("video");
  const controls = demo.querySelector(".cues");
  const cues = [...controls.querySelectorAll("button[data-t]")];
  const status = demo.querySelector("#film-status");
  const original = film.src;
  let selection = 0;
  let fullSource;
  let localUrl;
  let pending = false;
  let last;

  function updateCue() {
    const active = cues.filter(b => Number(b.dataset.t) <= film.currentTime).pop();
    if (active === last) return;
    last = active;
    cues.forEach(b => b.setAttribute("aria-pressed", String(b === active)));
  }

  function showFilm() {
    const top = document.querySelector(".bar").getBoundingClientRect().bottom;
    if (film.getBoundingClientRect().top < top || controls.getBoundingClientRect().bottom > innerHeight) {
      demo.scrollIntoView({block: "start", behavior: "instant"});
    }
  }

  function metadata() {
    if (film.error) return Promise.reject(film.error);
    if (film.readyState >= 1) return Promise.resolve();
    return new Promise((resolve, reject) => {
      function finish() {
        film.removeEventListener("loadedmetadata", finish);
        film.removeEventListener("error", finish);
        film.error ? reject(film.error) : resolve();
      }
      film.addEventListener("loadedmetadata", finish);
      film.addEventListener("error", finish);
    });
  }

  // Only use an in-memory file for preview servers without byte-range seeking.
  function wholeFilm() {
    if (!fullSource) {
      fullSource = fetch(original).then(response => {
        if (response.status !== 200) throw Error("Missing video");
        return response.blob();
      }).catch(error => {
        fullSource = null;
        throw error;
      });
    }
    return fullSource;
  }

  const failed = "实拍加载失败，请重选片段或使用下方的“单独打开视频”。";
  async function playAt(button) {
    const id = ++selection;
    const t = Number(button.dataset.t);
    const clock = button.querySelector("time").textContent;
    showFilm();
    pending = true;
    status.textContent = "正在缓冲 " + clock + "…";
    try {
      if (film.error) film.load();
      film.preload = "auto";
      await metadata();
      if (id !== selection) return;
      if (t && !localUrl && (!film.seekable.length || film.seekable.end(0) < t)) {
        const blob = await wholeFilm();
        if (id !== selection) return;
        localUrl = URL.createObjectURL(blob);
        film.src = localUrl;
        await metadata();
      }
      if (id !== selection) return;
      film.currentTime = t;
      updateCue();
      await film.play();
      if (id === selection && !film.seeking && film.readyState >= 3) clearStatus();
    } catch (error) {
      if (id !== selection) return;
      pending = false;
      status.textContent = error.name === "NotAllowedError"
        ? "已定位到 " + clock + "，请点击播放。" : error.name === "AbortError" ? "" : failed;
    }
  }

  function clearStatus() {
    pending = false;
    status.textContent = "";
  }
  cues.forEach(button => button.addEventListener("click", () => playAt(button)));
  film.addEventListener("timeupdate", updateCue);
  film.addEventListener("seeking", updateCue);
  film.addEventListener("waiting", () => {
    if (!pending && !film.paused) status.textContent = "正在缓冲…";
  });
  film.addEventListener("playing", () => {
    if (!film.paused && !film.seeking && film.readyState >= 3) clearStatus();
  });
  film.addEventListener("pause", () => {
    if (film.paused && !film.error && film.readyState) clearStatus();
  });
  film.addEventListener("error", () => { status.textContent = failed; });
  window.addEventListener("pagehide", event => {
    selection++;
    clearStatus();
    if (!event.persisted && localUrl) URL.revokeObjectURL(localUrl);
  });
})();
