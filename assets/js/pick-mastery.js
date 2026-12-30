// Playback comes from cropped simulation replays. No model, camera stream or training inputs.
(() => {
  // Keep links to the original long article useful, including links shared before serialization.
  const legacyLinks = [...document.querySelectorAll(".legacy a[id]")];
  if (legacyLinks.length) {
    const follow = () => {
      const target = legacyLinks.find(link => "#" + link.id === window.location.hash);
      if (target) window.location.replace(target.href);
    };
    follow();
    window.addEventListener("hashchange", follow);
  }

  const slider = document.querySelector("input#forecast");
  const films = [...document.querySelectorAll(".film")];
  const seconds = button => Number(button.dataset.seek);
  let activePlayer;

  function newFraction(radius) {
    // Smooth transition between the upper edge of the old range and the added disturbance.
    const t = Math.max(0, Math.min(1, (radius - 0.417) / (0.520 - 0.417)));
    return t * t * (3 - 2 * t);
  }

  if (slider) {
    const box = slider.closest(".slider");
    const buttons = [...box.querySelectorAll("[data-mm]")];
    const label = tenths => Number((tenths / 10).toFixed(1)) + "%";
    function paint() {
      const distance = slider.valueAsNumber;
      const share = Math.round(newFraction(distance) * 1000);
      box.querySelector("#mm").textContent = distance.toFixed(4) + " mm";
      box.querySelector("#base-share").textContent = label(1000 - share);
      box.querySelector("#new-share").textContent = label(share);
      box.querySelector(".mixbar span").style.width = label(1000 - share);
      slider.setAttribute("aria-valuetext", distance.toFixed(4) + " 毫米，新版占 " + label(share));
      for (const button of buttons) {
        button.setAttribute("aria-pressed", String(distance === Number(button.dataset.mm)));
      }
    }
    for (const button of buttons) {
      button.addEventListener("click", () => {
        slider.value = button.dataset.mm;
        paint();
      });
    }
    slider.addEventListener("input", paint);
    box.hidden = false;
    paint();
  }

  function selectCue(cues, time) {
    // Duplicated letters are matched by their actual cut time, never by glyph.
    for (let i = cues.length - 1; i >= 0; --i) {
      if (seconds(cues[i]) <= time + 0.0001) return cues[i];
    }
  }

  function setupPlayer(film) {
    const video = film.querySelector("video");
    const controls = film.querySelector(".controls, .chapters, .picker");
    const cues = [...controls.querySelectorAll("button[data-seek]")];
    const chapters = !controls.classList.contains("controls");
    const name = controls.querySelector("#piece-name");
    const fields = controls.querySelectorAll("#piece-note [data-field]");
    const source = video.src;
    const status = document.createElement("p");
    status.className = "status";
    status.setAttribute("role", "status");
    status.hidden = true;
    controls.after(status);
    const loading = document.createElement("span");
    loading.className = "load-note";
    loading.setAttribute("role", "status");
    loading.hidden = true;
    video.after(loading);

    let generation = 0;
    let last = null;
    let watchdog;
    let loadTimer;
    let cachedFile;
    let blobUrl;
    let started = false;
    let lastRequest;
    let halfSpeed = false;
    let frameRequestId;

    function followCuts(now, metadata) {
      frameRequestId = undefined;
      if (video.paused || video.ended) return;
      paint(metadata.mediaTime);
      frameRequestId = video.requestVideoFrameCallback(followCuts);
    }

    function hideLoading() {
      clearTimeout(loadTimer);
      loading.hidden = true;
    }

    function message(text, retry) {
      hideLoading();
      status.replaceChildren(text);
      status.hidden = !text;
      if (!retry) return;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "重新定位";
      button.addEventListener("click", () => jump(retry, true), { once: true });
      status.append(button);
    }

    function paint(time) {
      if (!started || !chapters) return;
      const active = selectCue(cues, typeof time === "number" ? time : video.currentTime);
      if (last === active) return;
      last?.removeAttribute("aria-current");
      last = active;
      if (!active) return;
      active.setAttribute("aria-current", "true");
      if (name) {
        name.textContent = active.getAttribute("aria-label");
        for (const field of fields) {
          const key = field.dataset.field;
          field.textContent = active.dataset[key] + (key === "depth" ? " mm" : "");
        }
      }
    }

    function ready() {
      if (video.error) return Promise.reject(video.error);
      if (video.readyState >= 1) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const cleanup = () => {
          video.removeEventListener("loadedmetadata", loaded);
          video.removeEventListener("error", failed);
          clearTimeout(timeout);
        };
        const loaded = () => { cleanup(); resolve(); };
        const failed = () => { cleanup(); reject(video.error); };
        const timeout = setTimeout(failed, 15000);
        video.addEventListener("loadedmetadata", loaded);
        video.addEventListener("error", failed);
        if (video.networkState === 0 || video.preload === "none") {
          video.preload = "metadata";
          video.load();
        }
      });
    }

    // Some local preview servers have no HTTP byte ranges. Cache only this chosen clip.
    async function loadWholeClip() {
      if (blobUrl || !/^https?:/.test(source)) return;
      if (!cachedFile) {
        cachedFile = fetch(source)
          .then(response => {
            if (response.status !== 200) throw Error("video unavailable");
            return response.blob();
          })
          .then(blob => {
            blobUrl = URL.createObjectURL(blob);
            video.src = blobUrl;
            video.preload = "metadata";
            video.load();
          })
          .catch(error => { cachedFile = null; throw error; });
      }
      await cachedFile;
    }

    function pauseOthers() {
      if (activePlayer && activePlayer !== cancelPending) activePlayer();
      activePlayer = cancelPending;
      for (const other of films) {
        if (other !== film) other.querySelector("video").pause();
      }
    }

    function cancelPending() {
      ++generation;
      clearTimeout(watchdog);
      hideLoading();
    }

    async function jump(button, recover = false) {
      const id = ++generation;
      lastRequest = button;
      clearTimeout(watchdog);
      pauseOthers();
      video.pause();
      message("");
      const start = seconds(button);
      const still = button.hasAttribute("data-still");
      loadTimer = setTimeout(() => {
        if (generation !== id) return;
        loading.textContent = name ? "正在载入第 " + (cues.indexOf(button) + 1) + " 件…" : "正在定位画面…";
        loading.hidden = false;
      }, 280);
      watchdog = setTimeout(() => {
        if (generation === id) message("定位较慢，可以重试或单看视频。", button);
      }, 7500);
      try {
        if (recover || video.error || cachedFile) await loadWholeClip();
        if (id !== generation) return;
        await ready();
        if (id !== generation) return;
        if (start && !blobUrl && (!video.seekable.length || video.seekable.end(video.seekable.length - 1) + 0.01 < start)) {
          await loadWholeClip();
          if (id !== generation) return;
          await ready();
        }
        if (id !== generation) return;
        started = true;
        halfSpeed = button.dataset.speed === "0.5";
        video.playbackRate = halfSpeed ? 0.5 : 1;
        video.currentTime = start;
        paint();
        if (!still) await video.play();
        if (id === generation && !video.seeking && video.readyState >= 2) {
          clearTimeout(watchdog);
          message("");
        }
      } catch (error) {
        if (id !== generation) return;
        clearTimeout(watchdog);
        hideLoading();
        if (error?.name === "NotAllowedError") message("已定位，点播放器里的播放键继续。");
        else if (error?.name !== "AbortError") message("视频未能定位，请重试或单看视频。", button);
      }
    }

    for (const button of cues) button.addEventListener("click", () => {
      const frame = video.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (frame.top < top - 8 && button.getBoundingClientRect().bottom - frame.top + top < innerHeight) {
        video.scrollIntoView({ block:"start" });
      }
      jump(button);
    });
    video.addEventListener("play", () => {
      pauseOthers();
      started = true;
      paint();
      if (chapters && video.requestVideoFrameCallback && frameRequestId === undefined) {
        frameRequestId = video.requestVideoFrameCallback(followCuts);
      }
    });
    video.addEventListener("playing", () => { clearTimeout(watchdog); message(""); });
    video.addEventListener("seeking", () => { started = true; paint(); });
    video.addEventListener("seeked", () => {
      if (lastRequest && Math.abs(video.currentTime - seconds(lastRequest)) < 0.1) {
        clearTimeout(watchdog);
        message("");
      }
      paint();
    });
    if (!video.requestVideoFrameCallback) video.addEventListener("timeupdate", paint);
    video.addEventListener("ended", () => {
      if (halfSpeed && video.playbackRate === 0.5) video.playbackRate = 1;
      halfSpeed = false;
      paint();
    });
    video.addEventListener("error", () => {
      clearTimeout(watchdog);
      message("视频暂时无法播放，可以单独打开。", lastRequest);
    });
    window.addEventListener("pagehide", event => {
      if (!event.persisted && blobUrl) URL.revokeObjectURL(blobUrl);
    });
    controls.hidden = false;
  }
  films.forEach(setupPlayer);

  const links = [...document.querySelectorAll(".outline a:not(.up)")];
  const sections = links.map(link => document.querySelector(link.hash));
  const back = document.querySelector(".chapter-return");
  if (!back || !sections.length) return;
  let current;
  let pending = false;
  function trackReading() {
    pending = false;
    let next = sections.length - 1;
    while (next >= 0 && sections[next].getBoundingClientRect().top > 138) --next;
    if (current === next) return;
    links[current]?.removeAttribute("aria-current");
    links[next]?.setAttribute("aria-current", "location");
    back.hidden = next < 0;
    if (next >= 0) {
      back.querySelector("span").textContent = (next + 1) + " / " + links.length + "　" +
        links[next].lastChild.textContent.trim();
    }
    current = next;
  }
  function schedule() {
    if (!pending) requestAnimationFrame(trackReading);
    pending = true;
  }
  window.addEventListener("scroll", schedule, { passive:true });
  window.addEventListener("resize", schedule);
  trackReading();
})();
