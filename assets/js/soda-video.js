// Keep article links and video timestamps independent. The film is one demonstration.
(() => {
  const film = document.querySelector('#film');
  const video = film.querySelector('video');
  const cues = [...film.querySelectorAll('button[data-at]')];
  const status = film.querySelector('#film-status');
  const stamp = film.querySelector('#from-time');
  const note = film.querySelector('#play-note');
  const speed = film.querySelector('#rate');
  const back = film.querySelector('.return-read');
  const chapters = [...document.querySelectorAll('.episode')];
  const url = new URL(location.href);
  const origin = chapters[Number(url.searchParams.get('from')) - 1];
  const original = video.src;
  let selection = 0;
  let objectUrl, transfer, slowRate, waiting;
  let started = false;
  let last = null;
  const clock = n => [Math.floor(n / 60), Math.floor(n % 60)].map(x => String(x).padStart(2, '0')).join(':');

  function restoreRate() {
    if (slowRate === undefined) return;
    if (video.playbackRate === 0.25) video.playbackRate = slowRate;
    slowRate = undefined;
  }

  function paintSpeed() {
    const rate = video.playbackRate;
    const text = rate === 1 ? '原速 1×' : rate === 0.25 ? '慢放 ¼×' : rate + '×';
    if (speed.textContent !== text) speed.textContent = text;
    speed.classList.toggle('slower', rate < 1);
  }

  function paint() {
    const t = video.currentTime;
    if (t >= 54.5 || t < 51.95) restoreRate();
    if (!started && t === 0) return;
    const active = [...cues].reverse().find(button => Number(button.dataset.at) <= t) || cues[0];
    if (stamp.textContent !== clock(t)) stamp.textContent = clock(t);
    paintSpeed();
    if (active === last) return;
    last = active;
    for (const button of cues) {
      button.setAttribute('aria-pressed', String(button === active));
    }
    note.textContent = active.dataset.hint;
    const chapter = origin || chapters.find(a => a.getAttribute('href') === active.dataset.article);
    if (chapter) {
      // Start a new article at its headline. A replay returns to the figure that sent the reader.
      back.href = chapter.getAttribute('href') + (origin ? '#watch' : '');
      const number = String(chapters.indexOf(chapter) + 1).padStart(2, '0');
      back.textContent = (origin ? '回第 ' : '读第 ') + number + ' 篇 · ' + chapter.dataset.topic + ' →';
    }
  }

  // A local Python http.server may report duration but offer no random access.
  function metadata() {
    if (video.error) return Promise.reject(video.error);
    if (video.readyState >= 1) return Promise.resolve();
    return new Promise((resolve, reject) => {
      function finish() {
        video.removeEventListener('loadedmetadata', finish);
        video.removeEventListener('error', finish);
        video.error ? reject(video.error) : resolve();
      }
      video.addEventListener('loadedmetadata', finish);
      video.addEventListener('error', finish);
    });
  }

  // A separate cache key keeps this whole-file request independent of stalled byte ranges.
  // Normal playback, including brief seeks, never needs a second download.
  function completeFilm() {
    if (transfer) return transfer.promise;
    const source = new URL(original);
    source.searchParams.set('full', '1');
    const controller = new AbortController();
    const promise = fetch(source.href, {signal: controller.signal}).then(response => {
      if (response.status !== 200) throw Error('Incomplete video');
      return response.blob();
    });
    transfer = {promise, controller};
    return promise;
  }

  function clearWait() {
    clearTimeout(waiting?.timer);
    waiting = undefined;
    if (transfer) {
      transfer.controller.abort();
      transfer = undefined;
    }
    status.textContent = '';
  }

  function buffer(t) {
    clearWait();
    const request = {t, selection};
    waiting = request;
    status.textContent = '正在缓冲 ' + clock(t) + '…';
    if (objectUrl || navigator.connection?.saveData) return;
    request.timer = setTimeout(async () => {
      if (waiting !== request || request.selection !== selection) return;
      status.textContent = '正在加载 ' + clock(t) + '，同时尝试备用播放…';
      try {
        const blob = await completeFilm();
        if (waiting !== request || request.selection !== selection) return;
        // The native player may have recovered or the viewer may have scrubbed elsewhere.
        if (video.readyState && (video.paused || Math.abs(video.currentTime - t) > 0.25)) return;
        await playAt(t, false, blob);
      } catch {
        if (waiting === request) status.textContent = '网络较慢，正在等待 ' + clock(t) + '，也可以重新点选片段。';
      }
    }, 3000);
  }

  function confirmPlayback() {
    if (video.paused || video.seeking || video.readyState < 3) return;
    clearWait();
    paint();
  }

  function showPlayer() {
    const rect = video.getBoundingClientRect();
    const top = Math.max(0, document.querySelector('.bar').getBoundingClientRect().bottom);
    if (rect.top < top || rect.bottom > innerHeight) {
      film.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  async function playAt(t, manual, blob) {
    const id = ++selection;
    if (manual) showPlayer();
    try {
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        video.src = objectUrl;
      }
      buffer(t);
      await metadata();
      if (id !== selection) return;
      if (t >= video.duration) {
        clearWait();
        status.textContent = '时间超出录像长度，请重新选一段。';
        return;
      }
      if (t > 0 && !objectUrl && (!video.seekable.length || video.seekable.end(0) < t)) {
        clearTimeout(waiting?.timer);
        const full = await completeFilm();
        if (id === selection) return playAt(t, false, full);
        return;
      }
      restoreRate();
      video.currentTime = t;
      if (t === 52) {
        slowRate = video.playbackRate;
        video.playbackRate = 0.25;
      }
      started = true;
      last = null;
      paint();
      await video.play();
      if (id === selection) confirmPlayback();
    } catch (error) {
      if (id !== selection) return;
      clearWait();
      if (error.name === 'AbortError') return;
      status.textContent = error.name === 'NotAllowedError'
        ? '已定位到 ' + clock(t) + '，请按播放器上的播放键。'
        : '片段暂时无法播放，请重试或打开原片。';
      if (error.name !== 'NotAllowedError') {
        const link = document.createElement('a');
        link.textContent = '单独打开录像';
        link.href = original;
        status.append(' ', link);
      }
    }
  }

  video.addEventListener('timeupdate', paint);
  video.addEventListener('ratechange', paintSpeed);
  video.addEventListener('seeked', paint);
  video.addEventListener('play', () => {
    started = true;
    paint();
  });
  // 'play' indicates intent. Only 'playing' confirms that frames are arriving.
  video.addEventListener('playing', confirmPlayback);
  video.addEventListener('waiting', () => {
    if (!video.paused && !waiting) buffer(video.currentTime);
  });
  video.addEventListener('seeking', () => {
    if (waiting && !video.paused && Math.abs(video.currentTime - waiting.t) > 0.25) buffer(video.currentTime);
  });
  video.addEventListener('pause', () => {
    if (video.paused && video.readyState && !video.error && waiting) clearWait();
  });
  for (const button of cues) {
    button.addEventListener('click', () => playAt(Number(button.dataset.at), true));
  }
  window.addEventListener('pagehide', event => {
    ++selection;
    clearWait();
    if (!event.persisted && objectUrl) URL.revokeObjectURL(objectUrl);
  });
  const time = url.searchParams.get('t');
  if (time !== null && /^\d{1,2}$/.test(time)) playAt(Number(time), false);
})();
