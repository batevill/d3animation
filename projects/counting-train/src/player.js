import { renderCountingFrame, renderScenicBackdrop } from "./drawWorld.js";
import fallbackTimeline from "../assets/timeline.json";
import { fetchProtectedBlob, installBrowserViewGuard, setButtonLoading } from "../../../shared/browserGuard.js";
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

const ONES = ["nol", "bir", "ikki", "uch", "toʻrt", "besh", "olti", "yetti", "sakkiz", "toʻqqiz"];
const TENS = ["", "oʻn", "yigirma", "oʻttiz", "qirq", "ellik", "oltmish", "yetmish", "sakson", "toʻqson"];

function numberToUzbek(n) {
  if (n < 0) return "minus " + numberToUzbek(-n);
  if (n < 10) return ONES[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? TENS[t] : `${TENS[t]} ${ONES[o]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    const prefix = h === 1 ? "yuz" : `${ONES[h]} yuz`;
    return rem === 0 ? prefix : `${prefix} ${numberToUzbek(rem)}`;
  }
  if (n < 1000000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    const prefix = th === 1 ? "ming" : `${numberToUzbek(th)} ming`;
    return rem === 0 ? prefix : `${prefix} ${numberToUzbek(rem)}`;
  }
  return String(n);
}

const EN_0_19 = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function numberToEnglish(n) {
  if (n < 0) return "minus " + numberToEnglish(-n);
  if (n < 20) return EN_0_19[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? EN_TENS[t] : `${EN_TENS[t]}-${EN_0_19[o].toLowerCase()}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    const prefix = `${EN_0_19[h]} hundred`;
    return rem === 0 ? prefix : `${prefix} ${numberToEnglish(rem).toLowerCase()}`;
  }
  if (n < 1000000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    const prefix = `${numberToEnglish(th)} thousand`;
    return rem === 0 ? prefix : `${prefix} ${numberToEnglish(rem).toLowerCase()}`;
  }
  return String(n);
}

function numberToWord(n, lang) {
  return lang === "en" ? numberToEnglish(n) : numberToUzbek(n);
}

function pickRandomVoice(voices, avoidId) {
  const pool = voices.filter((v) => v.id !== avoidId);
  return pool[Math.floor(Math.random() * pool.length)] || voices[0];
}

// Export mode compatibility
window.__DURATION = fallbackTimeline.duration;
window.__renderAt = (t) => renderCountingFrame(ctx, t, fallbackTimeline);

if (isExport) {
  renderCountingFrame(ctx, 0, fallbackTimeline);
  window.__READY = true;
} else {
  startDirectFolderPlayer();
}

async function startDirectFolderPlayer() {
  const fromParam = params.get("from");
  const toParam = params.get("to");
  const voiceParam = params.get("voice") || "random";
  const lang = resolveStudioLang(params);
  const speedParam = parseFloat(params.get("speed") || "0.84");
  const gapParam = parseFloat(params.get("gap") || "0.55");
  const minBeatParam = parseFloat(params.get("minBeat") || "1.40");
  const animalSfxEnabled = params.get("animalSfx") !== "0";
  const numSpeed = Number.isFinite(speedParam) ? Math.max(0.5, Math.min(1.5, speedParam)) : 0.84;
  const numGapMs = Number.isFinite(gapParam) ? Math.max(100, gapParam * 1000) : 550;
  const minBeatMs = Number.isFinite(minBeatParam) ? Math.max(400, minBeatParam * 1000) : 1400;

  const fromNum = fromParam !== null ? parseInt(fromParam, 10) : 0;
  const toNum = toParam !== null ? parseInt(toParam, 10) : 100;
  const stepRaw = parseInt(params.get("step") || "1", 10);
  const stepMag = Number.isNaN(stepRaw) || stepRaw === 0 ? 1 : Math.abs(stepRaw);

  const voiceBadge = document.getElementById("voice-badge");
  const overlay = document.getElementById("status-overlay");
  const overlaySpinner = document.getElementById("overlay-spinner");
  const overlayTitle = document.getElementById("overlay-title");
  const manualPlayBtn = document.getElementById("manual-play-btn");
  const replayBtn = document.getElementById("replay-btn");
  const backBtn = document.getElementById("back-btn") || document.querySelector(".top-bar a.btn");
  const hubBtn = document.getElementById("hub-btn");

  if (backBtn) {
    backBtn.href = `./index.html?lang=${lang}`;
  }
  if (lang === "en") {
    if (hubBtn) hubBtn.textContent = "Categories";
    if (backBtn) backBtn.textContent = "← Back";
    replayBtn.textContent = "Replay";
    manualPlayBtn.textContent = "▶ Play";
  }
  mountPlayerLangSwitch(lang);

  const dir = toNum >= fromNum ? 1 : -1;
  const step = dir * stepMag;
  const numbers = [];
  for (let n = fromNum; dir > 0 ? n <= toNum : n >= toNum; n += step) {
    numbers.push(n);
  }

  let playlist = [];
  let currentIndex = -1;
  let resumeIndex = 0;
  let stepStartClock = 0;
  let bgClock = 0;
  let lastNow = performance.now();
  let isPlaying = false;
  let pauseTimer = null;
  let finishRedirectTimer = null;
  const estimatedBeatSec = Math.max(minBeatMs / 1000, numGapMs / 1000 + 0.52 / numSpeed);
  const formReturnUrl = `./index.html?lang=${lang}`;

  const sessionId = (crypto.randomUUID?.() || Math.random().toString(36).slice(2, 10)).replace(/-/g, "").slice(0, 8);
  const blobCache = new Map();
  async function loadProtectedBlobUrl(url) {
    let blob = blobCache.get(url);
    if (!blob) {
      blob = await fetchProtectedBlob(url, sessionId);
      blobCache.set(url, blob);
    }
    return URL.createObjectURL(blob);
  }

  const bgMusic = new Audio();
  bgMusic.loop = true;
  bgMusic.volume = 0.28;
  let bgReadyPromise = null;
  function ensureBgMusicLoaded() {
    if (bgMusic.src) return Promise.resolve();
    if (!bgReadyPromise) {
      bgReadyPromise = loadProtectedBlobUrl("/counting-media/phrases/marimba_loop.mp3").then((bUrl) => {
        bgMusic.addEventListener("loadeddata", () => URL.revokeObjectURL(bUrl), { once: true });
        bgMusic.src = bUrl;
      });
    }
    return bgReadyPromise;
  }

  const speechAudio = new Audio();

  const POP_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  let sfxCtx = null;
  let lastAnimalSlot = -1;

  function ensureRawSfxCtx(tryResume = false) {
    try {
      if (!sfxCtx) sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (tryResume && sfxCtx.state === "suspended") {
        sfxCtx.resume().catch(() => {});
      }
      return sfxCtx;
    } catch {
      return null;
    }
  }

  function playTone(ctxAudio, startAt, freqFrom, freqTo, dur, peakGain) {
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqFrom, startAt);
    if (freqTo && freqTo !== freqFrom) {
      osc.frequency.exponentialRampToValueAtTime(freqTo, startAt + dur);
    }
    const attack = Math.min(0.012, dur * 0.25);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(peakGain, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    osc.connect(gain).connect(ctxAudio.destination);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.015);
  }

  function playSoftAnimalBloop(slot) {
    const ctxAudio = ensureRawSfxCtx(false);
    if (!ctxAudio || ctxAudio.state === "suspended") return;
    const f0 = 560 + (slot % 3) * 70;
    playTone(ctxAudio, ctxAudio.currentTime, f0, f0 + 340, 0.068, 0.035);
  }

  function scheduleNumberChime(ctxAudio, num, seqIdx) {
    const now = ctxAudio.currentTime;
    const isCentury = num !== null && num !== 0 && num % 100 === 0;
    const isDecade = num !== null && num !== 0 && num % 10 === 0;
    if (isDecade) {
      const notes = isCentury ? [1046.5, 1318.51, 1567.98, 2093.0] : [1046.5, 1318.51, 1567.98];
      const peakGain = isCentury ? 0.11 : 0.095;
      notes.forEach((nf, k) => {
        playTone(ctxAudio, now + k * 0.065, nf, nf, 0.24, peakGain);
      });
    } else {
      const nf = POP_SCALE[seqIdx % POP_SCALE.length] * 1.5;
      playTone(ctxAudio, now, nf, nf, 0.115, 0.11);
    }
  }

  function playNumberChime(num, seqIdx, stepIdx) {
    const ctxAudio = ensureRawSfxCtx(false);
    if (!ctxAudio) return;
    if (ctxAudio.state === "running") {
      scheduleNumberChime(ctxAudio, num, seqIdx);
      return;
    }
    ctxAudio
      .resume()
      .then(() => {
        if (isPlaying && currentIndex === stepIdx && ctxAudio.state === "running") {
          scheduleNumberChime(ctxAudio, num, seqIdx);
        }
      })
      .catch(() => {});
  }

  // Build virtual timeline snapshot for renderCountingFrame
  function buildLiveSnapshot() {
    const items = [];
    for (let i = 0; i <= currentIndex && i < playlist.length; i++) {
      const p = playlist[i];
      items.push({
        kind: p.kind,
        num: p.num,
        word: p.word,
        start: p.appearedAt ?? 0,
        end: i === currentIndex ? bgClock + 10 : (p.appearedAt ?? 0) - 0.001,
      });
    }
    const introItem = playlist[0];
    const introDur = introItem?.actualDurSec ?? 3.2;
    const outroDur = 1.6;
    const estDuration = introDur + numbers.length * estimatedBeatSec + outroDur;
    return {
      liveMode: true,
      lang,
      from: fromNum,
      to: toNum,
      numbers,
      totalNumbers: numbers.length,
      beatSec: estimatedBeatSec,
      introSec: introDur,
      outroSec: outroDur,
      duration: estDuration,
      items,
    };
  }

  const topBar = document.querySelector(".top-bar");

  function frameLoop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    bgClock += dt;

    if (isPlaying && animalSfxEnabled) {
      const slot = Math.floor(bgClock / 1.5);
      if (slot > lastAnimalSlot) {
        lastAnimalSlot = slot;
        playSoftAnimalBloop(slot);
      }
    }

    if (currentIndex >= 0 && playlist.length > 0) {
      const snap = buildLiveSnapshot();
      snap._safeTop = topBar ? topBar.getBoundingClientRect().bottom : 0;
      renderCountingFrame(ctx, bgClock, snap);
    } else {
      renderScenicBackdrop(ctx, bgClock);
    }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  function stopCurrent() {
    if (isPlaying && currentIndex >= 0) {
      resumeIndex = currentIndex;
    }
    isPlaying = false;
    if (pauseTimer) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
    if (finishRedirectTimer) {
      clearTimeout(finishRedirectTimer);
      finishRedirectTimer = null;
    }
    speechAudio.onended = null;
    speechAudio.pause();
    bgMusic.pause();
  }

  const guard = installBrowserViewGuard({
    sessionLabel: sessionId,
    lang,
    onFocusLost: stopCurrent,
    onResumeRequest: () => {
      if (playlist.length > 0 && overlay.classList.contains("hidden")) {
        startSequence(resumeIndex).catch(() => {});
      }
    },
    onPlayPause: () => {
      if (!manualPlayBtn.classList.contains("hidden")) {
        manualPlayBtn.click();
      } else if (isPlaying) {
        stopCurrent();
      } else if (playlist.length > 0) {
        startSequence(resumeIndex).catch(() => {});
      }
    },
  });

  async function resolveClipUrl(item) {
    if (item.url) return item.url;
    const r = await fetch(`/api/counting-word?num=${encodeURIComponent(item.num)}&voice=${encodeURIComponent(item.voice.id)}&lang=${lang}`);
    const j = await r.json();
    item.url = j.audioUrl;
    return item.url;
  }

  async function playStep(idx) {
    if (!isPlaying) return;
    if (idx >= playlist.length) {
      isPlaying = false;
      resumeIndex = 0;
      bgMusic.pause();
      finishRedirectTimer = setTimeout(() => {
        window.location.assign(formReturnUrl);
      }, 750);
      return;
    }
    currentIndex = idx;
    resumeIndex = idx;
    const item = playlist[idx];
    item.appearedAt = bgClock;
    stepStartClock = bgClock;

    voiceBadge.textContent = `${lang === "en" ? "Voice" : "Ovoz"}: ${item.voice.label}`;

    const url = await resolveClipUrl(item);
    const blobUrl = await loadProtectedBlobUrl(url);
    if (!isPlaying) {
      URL.revokeObjectURL(blobUrl);
      return;
    }

    speechAudio.onended = null;
    speechAudio.addEventListener("loadeddata", () => URL.revokeObjectURL(blobUrl), { once: true });
    speechAudio.src = blobUrl;
    speechAudio.preservesPitch = true;
    speechAudio.playbackRate = item.kind === "number" ? numSpeed : 1.0;
    speechAudio.onended = () => {
      if (!isPlaying) return;
      const playedMs = Number.isFinite(speechAudio.duration) ? (speechAudio.duration / (speechAudio.playbackRate || 1)) * 1000 : 400;
      if (item.kind === "intro") {
        item.actualDurSec = playedMs / 1000 + item.gapMs / 1000;
      }
      const waitMs = item.kind === "number" ? Math.max(item.gapMs, minBeatMs - playedMs) : item.gapMs;
      pauseTimer = setTimeout(() => {
        playStep(idx + 1).catch(console.error);
      }, waitMs);
    };
    await speechAudio.play();
    if (item.kind === "number") {
      playNumberChime(item.num, item.numSeqIdx ?? 0, idx);
    }
  }

  async function startSequence(startAtIdx = 0) {
    stopCurrent();
    isPlaying = true;
    ensureRawSfxCtx(true);
    try {
      await ensureBgMusicLoaded();
      if (startAtIdx === 0) bgMusic.currentTime = 0;
      await bgMusic.play();
    } catch {
      // Ignore if music fails before user interaction
    }
    await playStep(startAtIdx);
    overlay.classList.add("hidden");
    guard.hideShield();
  }

  try {
    overlayTitle.textContent = lang === "en" ? "Preparing audio..." : "Tayyorlanmoqda...";
    const introResp = await fetch(
      `/api/counting-intro?from=${encodeURIComponent(fromNum)}&to=${encodeURIComponent(toNum)}&step=${encodeURIComponent(stepMag)}&voice=${encodeURIComponent(voiceParam)}&lang=${lang}`
    );
    if (!introResp.ok) throw new Error(await introResp.text());
    const introData = await introResp.json();
    const voices = introData.voices;

    // Build playlist: Intro + numbers (switching random voice folder every 2, 3, or 4 numbers!) + Outro
    const list = [
      {
        kind: "intro",
        num: null,
        word: introData.text,
        voice: { id: introData.voiceId, label: introData.voiceLabel },
        url: introData.audioUrl,
        gapMs: 550,
      },
    ];

    let curVoice = { id: introData.voiceId, label: introData.voiceLabel };
    let blockLeft = 0;
    const bankedSet = new Set(introData.banked || []);

    for (let i = 0; i < numbers.length; i++) {
      const n = numbers[i];
      if (blockLeft <= 0) {
        blockLeft = 2 + Math.floor(Math.random() * 3); // 2, 3, or 4 numbers per voice!
        curVoice = voiceParam === "random" ? pickRandomVoice(voices, curVoice.id) : curVoice;
      }
      const directUrl = bankedSet.has(n) ? `/counting-media/voices/${lang}/${curVoice.id}/${n}.mp3` : null;
      list.push({
        kind: "number",
        num: n,
        numSeqIdx: i,
        word: numberToWord(n, lang),
        voice: curVoice,
        url: directUrl,
        gapMs: numGapMs,
      });
      blockLeft--;
    }

    const outroVoice = voiceParam === "random" ? pickRandomVoice(voices, curVoice.id) : curVoice;
    list.push({
      kind: "outro",
      num: null,
      word: lang === "en" ? "Great job!" : "Barakalla!",
      voice: outroVoice,
      url: `/counting-media/phrases/${outroVoice.id}/outro.mp3`,
      gapMs: 0,
    });

    playlist = list;

    const loadingLbl = lang === "en" ? "Loading..." : "Tayyorlanmoqda...";
    replayBtn.addEventListener("click", async () => {
      setButtonLoading(replayBtn, true, loadingLbl);
      try {
        await startSequence();
      } catch (err) {
        console.error(err);
      } finally {
        setButtonLoading(replayBtn, false);
      }
    });
    manualPlayBtn.addEventListener("click", async () => {
      setButtonLoading(manualPlayBtn, true, loadingLbl);
      try {
        await startSequence();
      } catch (err) {
        console.error(err);
      } finally {
        setButtonLoading(manualPlayBtn, false);
      }
    });

    try {
      await startSequence();
    } catch {
      stopCurrent();
      if (overlaySpinner) overlaySpinner.classList.add("hidden");
      overlayTitle.textContent = lang === "en" ? `Ready: ${fromNum} to ${toNum}!` : `${fromNum} dan ${toNum} gacha tayyor!`;
      manualPlayBtn.classList.remove("hidden");
    }
  } catch (err) {
    if (overlaySpinner) overlaySpinner.classList.add("hidden");
    overlayTitle.textContent = `${lang === "en" ? "Error" : "Xatolik"}: ${err.message}`;
  }
}
