// 小羊AI講堂：跳段落、目前段落標示、複製提示詞、看過紀錄
// 播放器可以是本機 <video>，或 YouTube（#player[data-yt]），兩者用同一套介面操作。
(function () {
  const page = document.querySelector(".video-page");
  const el = document.getElementById("player");
  let P = null; // { time(), dur(), seek(t), node }

  function setupNative(v) {
    P = { node: v, time: () => v.currentTime, dur: () => v.duration || 0,
          seek: (t) => { v.currentTime = t; v.play(); } };
    v.addEventListener("timeupdate", tick);
  }

  function setupYouTube(box) {
    const id = box.dataset.yt;
    window.onYouTubeIframeAPIReady = function () {
      const yt = new YT.Player(box, {
        videoId: id,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: () => {
            try { yt.setPlaybackQuality && yt.setPlaybackQuality("hd1440"); } catch (e) {}
            setInterval(tick, 500);
          },
        },
      });
      P = { node: document.querySelector(".yt-box"), time: () => (yt.getCurrentTime ? yt.getCurrentTime() : 0),
            dur: () => (yt.getDuration ? yt.getDuration() : 0),
            seek: (t) => { yt.seekTo(t, true); yt.playVideo(); } };
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  }

  if (el) { el.dataset.yt ? setupYouTube(el) : setupNative(el); }

  const chapBtns = [...document.querySelectorAll(".chapters .seek")];
  const lessons = [...document.querySelectorAll(".lesson")];
  const seenKey = page ? "xy-seen-" + page.dataset.vid : null;
  let lastIdx = -2;
  function tick() {
    if (!P) return;
    const t = P.time();
    let idx = -1;
    chapBtns.forEach((b, i) => { if (parseFloat(b.dataset.t) <= t + 0.2) idx = i; });
    if (idx !== lastIdx) {
      chapBtns.forEach((b, i) => b.classList.toggle("on", i === idx));
      lessons.forEach((l, i) => l.classList.toggle("now", i === idx));
      lastIdx = idx;
    }
    const d = P.dur();
    if (seenKey && d && t / d > 0.85) localStorage.setItem(seenKey, "1");
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".seek");
    if (b && P) {
      P.seek(parseFloat(b.dataset.t) || 0);
      P.node.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const c = e.target.closest(".copy");
    if (c) {
      const pre = c.closest(".prompt").querySelector("pre");
      navigator.clipboard.writeText(pre.innerText).then(() => {
        c.textContent = "已複製 ✓";
        c.classList.add("done");
        setTimeout(() => { c.textContent = "複製"; c.classList.remove("done"); }, 1600);
      });
    }
  });

  // 首頁：標示看過的影片
  document.querySelectorAll(".vcard").forEach((a) => {
    const id = (a.getAttribute("href") || "").replace(".html", "");
    if (localStorage.getItem("xy-seen-" + id)) a.classList.add("seen");
  });
})();

// 捲動超過一個畫面高才顯示右下角「回到頂部」
(function () {
  const b = document.querySelector(".to-top-float");
  if (!b) return;
  const f = () => b.classList.toggle("show", scrollY > innerHeight * 0.8);
  addEventListener("scroll", f, { passive: true }); f();
})();

// 「回上一頁」：從本站進來就回上一頁（保留原本捲動位置），否則回課程單元列表
(function () {
  const a = document.querySelector("a.back");
  if (!a) return;
  a.addEventListener("click", (e) => {
    if (document.referrer && new URL(document.referrer).host === location.host && history.length > 1) {
      e.preventDefault(); history.back();
    }
  });
})();
