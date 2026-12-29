import { renderCountryFrame } from "./worldScene.js";
import db from "../data/countries.json" with { type: "json" };
import { createProtectedAudioController, installBrowserViewGuard, setButtonLoading } from "../../../shared/browserGuard.js";
import { mountPlayerLangSwitch, resolveStudioLang } from "../../../shared/studioLang.js";
import { resizeCanvasHiDpi } from "../../../shared/tvMode.js";

const params = new URLSearchParams(window.location.search);
const isExport = params.get("export") === "1";

if (isExport) {
  document.body.classList.add("export-mode");
}

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d", isExport ? { willReadFrequently: true } : undefined);

function resize() {
  resizeCanvasHiDpi(canvas, ctx, isExport, 1080, 1920);
}
resize();
window.addEventListener("resize", resize);

function buildFallbackTimeline(country = db.countries[42], lang = "uz") {
  return {
    lang,
    totalCountries: db.totalCount,
    duration: 18.5,
    palette: { bg1: "#1e1b4b", bg2: "#0f172a", accent: "#fbbf24", badge: "#f59e0b" },
    country,
    items: [
      { kind: "hook", start: 0, end: 3.5 },
      { kind: "location", start: 3.5, end: 7.5 },
      { kind: "stats", start: 7.5, end: 11.5 },
      { kind: "fact", start: 11.5, end: 15.5 },
      { kind: "outro", start: 15.5, end: 18.5 },
    ],
  };
}

if (isExport) {
  const fallback = buildFallbackTimeline();
  window.__DURATION = fallback.duration;
  window.__renderAt = (t) => renderCountryFrame(ctx, t, fallback);
  renderCountryFrame(ctx, 0, fallback);
  window.__READY = true;
} else {
  startLiveCountryPlayer();
}

async function startLiveCountryPlayer() {
  const lang = resolveStudioLang(params);
  let countryQuery = params.get("country") || "UZB";

  const overlay = document.getElementById("status-overlay");
  const overlaySpinner = document.getElementById("overlay-spinner");
  const overlayTitle = document.getElementById("overlay-title");
  const manualPlayBtn = document.getElementById("manual-play-btn");
  const replayBtn = document.getElementById("replay-btn");
  const rerollBtn = document.getElementById("reroll-btn");
  const countryBadge = document.getElementById("country-badge");
  const hubBtn = document.getElementById("hub-btn");
  const backBtn = document.getElementById("back-btn");

  if (backBtn) {
    backBtn.href = `./index.html?lang=${lang}`;
  }
  if (lang === "en") {
    if (hubBtn) hubBtn.textContent = "Categories";
    if (backBtn) backBtn.textContent = "← Countries";
    replayBtn.textContent = "Replay";
    rerollBtn.textContent = "🎲 Random";
    manualPlayBtn.textContent = "▶ Play";
  }
  mountPlayerLangSwitch(lang);

  const audio = createProtectedAudioController({ loop: false });
  const guard = installBrowserViewGuard({
    sessionLabel: "WORLD",
    lang,
    onFocusLost: () => audio.pause(),
    onResumeRequest: () => {
      if (audio.isLoaded() && overlay.classList.contains("hidden")) {
        audio.start(audio.getPausedOffset()).catch(() => {});
      }
    },
    onPlayPause: () => {
      if (!manualPlayBtn.classList.contains("hidden")) {
        manualPlayBtn.click();
      } else if (audio.isPlaying()) {
        audio.pause();
      } else if (audio.isLoaded()) {
        audio.start(audio.getPausedOffset()).catch(() => {});
      }
    },
  });

  const topBar = document.querySelector(".top-bar");
  let activeTimeline = null;
  let loadSeq = 0;
  let idleClock = 0;
  let lastNow = performance.now();
  const previewTimeline = buildFallbackTimeline(db.countries[42], lang);

  function frameLoop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    idleClock += dt;
    const safeTop = topBar ? topBar.getBoundingClientRect().bottom : 0;

    if (activeTimeline && audio.isLoaded()) {
      activeTimeline._safeTop = safeTop;
      renderCountryFrame(ctx, audio.getTime(), activeTimeline);
    } else {
      previewTimeline._safeTop = safeTop;
      renderCountryFrame(ctx, idleClock % previewTimeline.duration, previewTimeline);
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  async function loadAndPlay(targetCountry) {
    const mySeq = ++loadSeq;
    audio.clear();
    overlay.classList.remove("hidden");
    if (overlaySpinner) overlaySpinner.classList.remove("hidden");
    manualPlayBtn.classList.add("hidden");
    overlayTitle.textContent =
      lang === "en"
        ? "Generating country map & voice narration..."
        : "Davlat xaritasi va ovoz tayyorlanmoqda...";

    const q = new URLSearchParams({
      country: targetCountry || "random",
      lang,
    });
    const resp = await fetch(`/api/country-build?${q.toString()}`, { cache: "no-store" });
    if (!resp.ok) throw new Error(await resp.text());
    const data = await resp.json();
    if (mySeq !== loadSeq) return;

    activeTimeline = data.timeline;
    const c = activeTimeline.country;
    countryQuery = c.iso3;
    guard.setSessionLabel(data.sessionId || c.iso3);
    countryBadge.textContent = `#${c.num} • ${lang === "en" ? c.en : c.uz} (${c.iso3})`;

    await audio.load(data.audioUrl, data.sessionId || "live");
    if (mySeq !== loadSeq) return;

    try {
      const started = await audio.start(0);
      if (started) {
        overlay.classList.add("hidden");
        guard.hideShield();
      } else {
        if (overlaySpinner) overlaySpinner.classList.add("hidden");
        overlayTitle.textContent = lang === "en" ? "Ready to watch!" : "Ko‘rishga tayyor!";
        manualPlayBtn.classList.remove("hidden");
      }
    } catch {
      if (overlaySpinner) overlaySpinner.classList.add("hidden");
      overlayTitle.textContent = lang === "en" ? "Ready to watch!" : "Ko‘rishga tayyor!";
      manualPlayBtn.classList.remove("hidden");
    }
  }

  const loadingLbl = lang === "en" ? "Loading..." : "Tayyorlanmoqda...";

  manualPlayBtn.addEventListener("click", async () => {
    if (!audio.isLoaded()) return;
    setButtonLoading(manualPlayBtn, true, loadingLbl);
    try {
      await audio.start(audio.getPausedOffset());
      overlay.classList.add("hidden");
      guard.hideShield();
    } finally {
      setButtonLoading(manualPlayBtn, false);
    }
  });

  replayBtn.addEventListener("click", async () => {
    if (!audio.isLoaded()) return;
    setButtonLoading(replayBtn, true, loadingLbl);
    try {
      await audio.start(0);
      overlay.classList.add("hidden");
      guard.hideShield();
    } finally {
      setButtonLoading(replayBtn, false);
    }
  });

  rerollBtn.addEventListener("click", async () => {
    setButtonLoading(rerollBtn, true, loadingLbl);
    setButtonLoading(replayBtn, true, loadingLbl);
    try {
      await loadAndPlay("random");
    } catch (err) {
      if (overlaySpinner) overlaySpinner.classList.add("hidden");
      overlayTitle.textContent = `${lang === "en" ? "Error" : "Xatolik"}: ${err.message}`;
    } finally {
      setButtonLoading(rerollBtn, false);
      setButtonLoading(replayBtn, false);
    }
  });

  loadAndPlay(countryQuery).catch((err) => {
    if (overlaySpinner) overlaySpinner.classList.add("hidden");
    overlayTitle.textContent = `${lang === "en" ? "Error" : "Xatolik"}: ${err.message}`;
  });
}
