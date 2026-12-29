/**
 * Client-side view-only playback helpers for browser preview pages.
 * NEVER imported/activated during `?export=1` or Node Skia CLI exports.
 */
import { initStudioTvSupport, isAppMode } from "./tvMode.js";

export async function fetchProtectedBlob(url, sessionId = "live") {
  const resp = await fetch(url, {
    cache: "no-store",
    headers: {
      "X-Quiz-Player": "1",
      "X-Session-Id": sessionId,
    },
  });
  if (!resp.ok) {
    throw new Error(`Audio load failed (${resp.status})`);
  }
  return resp.blob();
}

export async function fetchProtectedAudioBuffer(audioCtx, url, sessionId = "live") {
  const blob = await fetchProtectedBlob(url, sessionId);
  const buf = await blob.arrayBuffer();
  return audioCtx.decodeAudioData(buf);
}

export function installBrowserViewGuard({
  sessionLabel = "LIVE",
  lang = "uz",
  onFocusLost = null,
  onResumeRequest = null,
  onPlayPause = null,
  isPlayer = true,
} = {}) {
  const isEn = lang === "en";
  const appOrTv = isAppMode();
  initStudioTvSupport({ isPlayer, onPlayPause });

  const blockEvent = (e) => e.preventDefault();
  document.addEventListener("contextmenu", blockEvent);
  document.addEventListener("dragstart", blockEvent);
  document.addEventListener("selectstart", blockEvent);
  document.body.style.userSelect = "none";
  document.body.style.webkitUserSelect = "none";

  // Privacy shield pauses and blurs preview when tab/window loses focus (web browser only)
  const shield = document.createElement("div");
  shield.id = "view-privacy-shield";
  shield.style.cssText = [
    "position:fixed", "inset:0", "z-index:45",
    "background:rgba(15,23,42,0.84)", "backdrop-filter:blur(18px)",
    "display:none", "align-items:center", "justify-content:center",
    "flex-direction:column", "gap:14px", "color:#ffffff",
    "font-family:inherit", "text-align:center", "padding:24px",
  ].join(";");
  const msg = document.createElement("div");
  msg.style.cssText = "font-size:20px;font-weight:900;max-width:420px;";
  msg.textContent = isEn
    ? "Playback paused while window is inactive"
    : "Oyna nofaol bo‘lgani uchun ijro to‘xtatildi";
  const resumeBtn = document.createElement("button");
  resumeBtn.type = "button";
  resumeBtn.style.cssText = [
    "padding:12px 26px", "border:none", "border-radius:999px",
    "background:#10b981", "color:#fff", "font-size:16px",
    "font-weight:900", "cursor:pointer",
  ].join(";");
  resumeBtn.textContent = isEn ? "▶ Resume" : "▶ Davom etish";
  shield.append(msg, resumeBtn);
  document.body.appendChild(shield);

  let wm = null;
  let wmTimer = null;
  const setSessionLabel = (sid) => {
    if (!wm) return;
    const shortId = String(sid || sessionLabel).slice(0, 8).toUpperCase();
    wm.textContent = `VIEW ONLY • ${shortId}`;
  };

  if (!appOrTv) {
    // Subtle drifting session watermark overlay (browser preview only, hidden in TV/APK app mode)
    wm = document.createElement("div");
    wm.id = "view-watermark";
    wm.style.cssText = [
      "position:fixed", "z-index:15", "pointer-events:none",
      "color:rgba(255,255,255,0.28)", "text-shadow:0 1px 2px rgba(15,23,42,0.45)",
      "font-size:13px", "font-weight:900", "letter-spacing:0.06em",
      "padding:4px 10px", "border-radius:999px",
      "transition:left 1.8s ease, top 1.8s ease",
      "left:14%", "top:80%",
    ].join(";");
    setSessionLabel(sessionLabel);
    document.body.appendChild(wm);

    let wmStep = 0;
    wmTimer = setInterval(() => {
      wmStep = (wmStep + 1) % 4;
      const positions = [
        ["14%", "80%"],
        ["62%", "78%"],
        ["60%", "18%"],
        ["16%", "20%"],
      ];
      wm.style.left = positions[wmStep][0];
      wm.style.top = positions[wmStep][1];
    }, 4000);
  }

  function showShield({ pauseOnly = false } = {}) {
    if (onFocusLost) onFocusLost();
    if (pauseOnly) return;
    shield.style.display = "flex";
    resumeBtn.focus({ preventScroll: true });
  }

  resumeBtn.addEventListener("click", () => {
    shield.style.display = "none";
    if (onResumeRequest) onResumeRequest();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) showShield({ pauseOnly: appOrTv });
  });
  if (!appOrTv) {
    window.addEventListener("blur", () => showShield());
  }

  document.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (
      key === "f12" ||
      key === "printscreen" ||
      (ctrl && ["s", "u", "p"].includes(key)) ||
      (ctrl && e.shiftKey && ["i", "j", "c"].includes(key))
    ) {
      e.preventDefault();
      if (key === "printscreen") {
        showShield();
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText("").catch(() => {});
        }
      }
    }
  });

  return {
    setSessionLabel,
    hideShield: () => {
      shield.style.display = "none";
    },
    destroy: () => clearInterval(wmTimer),
  };
}

/**
 * Shared Web Audio playback controller without any DOM `<audio>` tag.
 */
export function createProtectedAudioController({ loop = false, onEnded = null } = {}) {
  let audioCtx = null;
  let decodedBuffer = null;
  let sourceNode = null;
  let playStartedAt = 0;
  let pausedOffset = 0;
  let playing = false;

  function ensureCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    return audioCtx;
  }

  function stopSource() {
    if (!sourceNode) return;
    sourceNode.onended = null;
    try {
      sourceNode.stop();
    } catch {
      // already stopped
    }
    sourceNode.disconnect();
    sourceNode = null;
  }

  function getTime() {
    if (!decodedBuffer) return 0;
    if (!playing || !audioCtx) return pausedOffset;
    const raw = Math.max(0, audioCtx.currentTime - playStartedAt);
    if (loop && decodedBuffer.duration > 0) return raw % decodedBuffer.duration;
    return Math.min(decodedBuffer.duration, raw);
  }

  function pause() {
    if (!playing) return;
    pausedOffset = getTime();
    playing = false;
    stopSource();
  }

  function clear() {
    pause();
    decodedBuffer = null;
    pausedOffset = 0;
  }

  async function load(url, sessionId = "live") {
    clear();
    const ctx = ensureCtx();
    decodedBuffer = await fetchProtectedAudioBuffer(ctx, url, sessionId);
    return decodedBuffer;
  }

  async function start(offsetSec = 0) {
    if (!decodedBuffer) return false;
    const ctx = ensureCtx();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state !== "running") return false;
    stopSource();
    const maxOff = Math.max(0, decodedBuffer.duration - 0.02);
    const safeOffset = Math.max(0, Math.min(maxOff, offsetSec));
    const src = ctx.createBufferSource();
    src.buffer = decodedBuffer;
    src.loop = Boolean(loop);
    src.connect(ctx.destination);
    pausedOffset = safeOffset;
    playStartedAt = ctx.currentTime - safeOffset;
    playing = true;
    src.onended = () => {
      if (!loop && playing && getTime() >= decodedBuffer.duration - 0.05) {
        playing = false;
        pausedOffset = 0;
        if (onEnded) onEnded();
      }
    };
    src.start(0, safeOffset);
    sourceNode = src;
    return true;
  }

  return {
    load,
    start,
    pause,
    clear,
    getTime,
    getPausedOffset: () => pausedOffset,
    isLoaded: () => Boolean(decodedBuffer),
    isPlaying: () => playing,
  };
}

function ensureLoadingStyles() {
  if (document.getElementById("agy-loading-style")) return;
  const style = document.createElement("style");
  style.id = "agy-loading-style";
  style.textContent = [
    "@keyframes agy-spin { to { transform: rotate(360deg); } }",
    ".agy-spinner { display: inline-block; width: 1em; height: 1em; border: 2.5px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: agy-spin 0.65s linear infinite; vertical-align: -0.15em; flex-shrink: 0; }",
    "button.agy-loading { display: inline-flex !important; align-items: center; justify-content: center; gap: 8px; opacity: 0.78 !important; cursor: wait !important; pointer-events: none; }",
    "a.agy-card-loading { opacity: 0.78 !important; pointer-events: none; border-color: #38bdf8 !important; }",
  ].join("\n");
  document.head.appendChild(style);
}

/**
 * Show an inline spinner + loading label on a button and prevent double-clicks.
 */
export function setButtonLoading(btn, loading, label = null) {
  if (!btn) return;
  ensureLoadingStyles();
  if (loading) {
    if (btn.dataset.agyBusy !== "1") {
      btn.dataset.agyOrigText = btn.textContent || "";
      btn.dataset.agyBusy = "1";
    }
    btn.disabled = true;
    btn.classList.add("agy-loading");
    const spin = document.createElement("span");
    spin.className = "agy-spinner";
    spin.setAttribute("aria-hidden", "true");
    const txt = document.createElement("span");
    txt.textContent = label || btn.dataset.agyOrigText || "Loading...";
    btn.replaceChildren(spin, txt);
    return;
  }
  const restoreText = label !== null ? label : (btn.dataset.agyOrigText ?? btn.textContent ?? "");
  delete btn.dataset.agyBusy;
  delete btn.dataset.agyOrigText;
  btn.disabled = false;
  btn.classList.remove("agy-loading");
  btn.textContent = restoreText;
}

let pageshowBound = false;
function ensurePageshowReset() {
  if (pageshowBound) return;
  pageshowBound = true;
  window.addEventListener("pageshow", () => {
    document.querySelectorAll("button.agy-loading").forEach((b) => setButtonLoading(b, false));
    document.querySelectorAll("a.agy-card-loading").forEach((a) => {
      a.classList.remove("agy-card-loading");
      const badge = a.querySelector(".agy-card-spinner");
      if (badge) badge.remove();
    });
  });
}

/**
 * Show loading state on form submit unless a prior validator called preventDefault().
 */
export function bindFormSubmitLoading(form, btn, getLabel = () => "Tayyorlanmoqda...") {
  if (!form || !btn) return;
  ensurePageshowReset();
  form.addEventListener("submit", (e) => {
    if (e.defaultPrevented) return;
    setButtonLoading(btn, true, typeof getLabel === "function" ? getLabel() : getLabel);
  });
}

/**
 * Scale a fixed 1080x1920 preview stage smoothly inside its `#stage-wrap` container.
 */
export function bindPreviewStageFit(stage, stageWrap, isExport = false) {
  function fit() {
    if (isExport) {
      stage.style.transform = "none";
      return;
    }
    const pad = window.innerWidth <= 1100 ? 12 : 0;
    const availW = Math.max(100, (stageWrap ? stageWrap.clientWidth : window.innerWidth) - pad);
    const availH = Math.max(100, (stageWrap ? stageWrap.clientHeight : window.innerHeight) - pad);
    const scale = Math.min(availW / 1080, availH / 1920);
    stage.style.transform = `scale(${scale})`;
  }
  fit();
  if (!isExport) {
    window.addEventListener("resize", fit);
    if (stageWrap && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(fit).observe(stageWrap);
    }
  }
  return fit;
}

/**
 * Shared Play/Pause/Restart HUD wiring for static-asset preview projects.
 */
export function mountProtectedLoopHud({
  audioUrl,
  sessionLabel = "PREVIEW",
  lang = "en",
  duration = 0,
  updateAt,
  toggleBtnId = "toggle-play",
  restartBtnId = "restart",
  timeLabelId = "time-label",
} = {}) {
  const isEn = lang === "en";
  const playLabel = isEn ? "Play" : "Ijro etish";
  const pauseLabel = isEn ? "Pause" : "Pauza";
  const loadingLabel = isEn ? "Loading..." : "Yuklanmoqda...";
  const toggleBtn = document.getElementById(toggleBtnId);
  const restartBtn = document.getElementById(restartBtnId);
  const timeLabel = document.getElementById(timeLabelId);

  const audio = createProtectedAudioController({ loop: true });
  let audioReady = audio.load(audioUrl, sessionLabel.toLowerCase());
  audioReady.catch(() => {});

  async function ensureAudioReady() {
    if (audio.isLoaded()) return;
    try {
      await audioReady;
    } catch {
      audioReady = audio.load(audioUrl, sessionLabel.toLowerCase());
      await audioReady;
    }
  }

  const guard = installBrowserViewGuard({
    sessionLabel,
    lang,
    onFocusLost: () => {
      audio.pause();
      setButtonLoading(toggleBtn, false, playLabel);
    },
    onResumeRequest: async () => {
      setButtonLoading(toggleBtn, true, loadingLabel);
      try {
        await ensureAudioReady();
        await audio.start(audio.getPausedOffset());
        setButtonLoading(toggleBtn, false, pauseLabel);
      } catch (err) {
        console.error(err);
        setButtonLoading(toggleBtn, false, playLabel);
      }
    },
    onPlayPause: () => toggleBtn?.click(),
  });

  updateAt(0);

  toggleBtn.addEventListener("click", async () => {
    if (!audio.isPlaying()) {
      setButtonLoading(toggleBtn, true, loadingLabel);
      try {
        await ensureAudioReady();
        const started = await audio.start(audio.getPausedOffset());
        setButtonLoading(toggleBtn, false, started ? pauseLabel : playLabel);
        if (started) guard.hideShield();
      } catch (err) {
        console.error(err);
        timeLabel.textContent = `Audio error: ${err?.message || "load failed"}`;
        setButtonLoading(toggleBtn, false, playLabel);
      }
    } else {
      audio.pause();
      setButtonLoading(toggleBtn, false, playLabel);
    }
  });

  restartBtn.addEventListener("click", async () => {
    setButtonLoading(restartBtn, true, loadingLabel);
    try {
      await ensureAudioReady();
      const started = await audio.start(0);
      updateAt(0);
      setButtonLoading(toggleBtn, false, started ? pauseLabel : playLabel);
      if (started) guard.hideShield();
    } catch (err) {
      console.error(err);
      timeLabel.textContent = `Audio error: ${err?.message || "load failed"}`;
      setButtonLoading(toggleBtn, false, playLabel);
    } finally {
      setButtonLoading(restartBtn, false);
    }
  });

  function loop() {
    const elapsed = audio.isLoaded() ? audio.getTime() : 0;
    if (audio.isPlaying()) {
      updateAt(elapsed);
    }
    timeLabel.textContent = `${elapsed.toFixed(2)}s / ${duration.toFixed(2)}s`;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
