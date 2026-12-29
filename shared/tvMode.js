/**
 * TV, Online APK/WebView, HiDPI Canvas, Overscan Safe-Area & Spatial D-Pad Navigation utilities.
 * Keeps `?export=1` and Node Skia renders 100% untouched.
 */

const STORAGE_TV_KEY = "d3animation_tv_mode";
const STORAGE_APP_KEY = "d3animation_app_mode";

function safeReadSession(key) {
  try {
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function safeWriteSession(key, val) {
  try {
    if (val === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, val);
  } catch {
    // ignore storage errors
  }
}

export function isTvUserAgent() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return (
    /Android\s*TV|GoogleTV|BRAVIA|AFT[A-Z0-9]|SHIELD|MiBOX|MiTV|Tizen|Web0S|SMART-TV|SmartTV|CrKey/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua) && window.innerWidth >= 960)
  );
}

export function isTvMode(searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "")) {
  const q = searchParams.get("tv");
  if (q === "1" || q === "true") {
    safeWriteSession(STORAGE_TV_KEY, "1");
    return true;
  }
  if (q === "0" || q === "false") {
    safeWriteSession(STORAGE_TV_KEY, "0");
    return false;
  }
  const stored = safeReadSession(STORAGE_TV_KEY);
  if (stored === "1") return true;
  if (stored === "0") return false;
  return isTvUserAgent();
}

export function isAppMode(searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "")) {
  const q = searchParams.get("app");
  if (q === "1" || q === "true") {
    safeWriteSession(STORAGE_APP_KEY, "1");
    return true;
  }
  if (q === "0" || q === "false") {
    safeWriteSession(STORAGE_APP_KEY, "0");
    return false;
  }
  return safeReadSession(STORAGE_APP_KEY) === "1" || isTvMode(searchParams);
}

/**
 * Resizes a 2D canvas cleanly with clamped HiDPI sharpness (max 2x DPR for smooth TV/4K performance).
 * Export mode keeps exact fixed dimensions (`1080x1920`) at 1x DPR.
 */
export function resizeCanvasHiDpi(canvas, ctx, isExport = false, exportW = 1080, exportH = 1920) {
  if (!canvas || !ctx) return { W: exportW, H: exportH, dpr: 1 };
  if (isExport) {
    canvas.width = exportW;
    canvas.height = exportH;
    ctx._logicalW = exportW;
    ctx._logicalH = exportH;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return { W: exportW, H: exportH, dpr: 1 };
  }
  const w = Math.max(1, Math.round(window.innerWidth));
  const h = Math.max(1, Math.round(window.innerHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw) canvas.width = bw;
  if (canvas.height !== bh) canvas.height = bh;
  ctx._logicalW = w;
  ctx._logicalH = h;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { W: w, H: h, dpr };
}

function isVisibleFocusable(el) {
  if (!el || el.disabled) return false;
  if (el.closest(".hidden")) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
}

function getFocusableScope() {
  const modalGate = document.querySelector("#lang-gate:not(.hidden)");
  if (modalGate) return modalGate;
  const shield = document.querySelector("#view-privacy-shield");
  if (shield && window.getComputedStyle(shield).display !== "none") return shield;
  const overlay = document.querySelector("#status-overlay:not(.hidden), #overlay:not(.hidden)");
  if (overlay) {
    const inside = overlay.querySelectorAll("button, a[href], select, input");
    if ([...inside].some(isVisibleFocusable)) return overlay;
  }
  return document;
}

function findNextSpatialTarget(current, dir, candidates) {
  if (!current || !candidates.includes(current)) {
    return candidates[0] || null;
  }
  const cr = current.getBoundingClientRect();
  const cx = cr.left + cr.width / 2;
  const cy = cr.top + cr.height / 2;

  let best = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const ex = r.left + r.width / 2;
    const ey = r.top + r.height / 2;
    const dx = ex - cx;
    const dy = ey - cy;

    let mainDist = 0;
    let crossDist = 0;
    if (dir === "left") {
      if (dx >= -4) continue;
      mainDist = -dx;
      crossDist = Math.abs(dy);
    } else if (dir === "right") {
      if (dx <= 4) continue;
      mainDist = dx;
      crossDist = Math.abs(dy);
    } else if (dir === "up") {
      if (dy >= -4) continue;
      mainDist = -dy;
      crossDist = Math.abs(dx);
    } else if (dir === "down") {
      if (dy <= 4) continue;
      mainDist = dy;
      crossDist = Math.abs(dx);
    }

    const score = mainDist + crossDist * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

let dpadInstalled = false;

export function installDpadNavigation({
  onBack = null,
  onPlayPause = null,
  onUserActivity = null,
} = {}) {
  if (dpadInstalled) return;
  dpadInstalled = true;

  const ensureInitialFocus = () => {
    const scope = getFocusableScope();
    const active = document.activeElement;
    if (active && active !== document.body && scope.contains(active) && isVisibleFocusable(active)) {
      return;
    }
    const preferred =
      scope.querySelector?.("[data-pick-lang='uz'], #manual-play-btn:not(.hidden), #play-btn, #submit-btn, a.card[data-card], button, a[href], select");
    if (preferred && isVisibleFocusable(preferred)) {
      preferred.focus({ preventScroll: true });
    }
  };

  if (isTvMode()) {
    setTimeout(ensureInitialFocus, 120);
  }

  document.addEventListener("keydown", (e) => {
    if (document.body.classList.contains("export-mode")) return;
    if (onUserActivity) onUserActivity();

    const key = e.key;
    const active = document.activeElement;
    const isTextInput =
      active &&
      active.tagName === "INPUT" &&
      ["text", "search", "email", "url", "password", "number"].includes((active.type || "").toLowerCase());

    const dirMap = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
    };

    if (dirMap[key]) {
      // Let text search inputs move cursor horizontally when non-empty
      if (isTextInput && (key === "ArrowLeft" || key === "ArrowRight") && !active.readOnly && active.value.length > 0) {
        return;
      }
      document.body.classList.add("dpad-active");
      const scope = getFocusableScope();
      const candidates = [...scope.querySelectorAll("a[href], button, select, input:not([type='hidden']), [tabindex]:not([tabindex='-1'])")].filter(
        isVisibleFocusable
      );
      if (!candidates.length) return;
      const next = findNextSpatialTarget(active, dirMap[key], candidates);
      if (next) {
        e.preventDefault();
        next.focus();
        if (typeof next.scrollIntoView === "function") {
          next.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        }
      }
      return;
    }

    if (key === "Select" || e.keyCode === 23) {
      if (active && isVisibleFocusable(active)) {
        e.preventDefault();
        active.click();
      }
      return;
    }

    if (key === "MediaPlayPause" || key === "Pause" || e.keyCode === 179 || e.keyCode === 85) {
      if (onPlayPause) {
        e.preventDefault();
        onPlayPause();
      }
      return;
    }

    if (key === "Escape" || key === "GoBack" || (key === "Backspace" && !isTextInput)) {
      if (onBack) {
        const handled = onBack(e);
        if (handled) {
          e.preventDefault();
          return;
        }
      }
      const gate = document.querySelector("#lang-gate:not(.hidden)");
      if (gate) {
        e.preventDefault();
        gate.querySelector("[data-pick-lang]")?.click();
        return;
      }
      const backEl = document.querySelector("#back-btn, #hub-back-btn, #hub-back-link, #hub-btn, a.hub-back, a.back");
      if (backEl && isVisibleFocusable(backEl)) {
        e.preventDefault();
        backEl.click();
      }
    }
  });
}

/**
 * Adds `-` and `+` remote-friendly stepper buttons around `<input type="number">` in TV mode
 * so users never have to fight an on-screen TV keyboard to change counts or ranges.
 */
export function enhanceNumericSteppersForTv() {
  if (!isTvMode()) return;
  document.querySelectorAll('input[type="number"]').forEach((input) => {
    if (input.closest(".tv-num-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "tv-num-wrap";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.className = "tv-step-btn";
    decBtn.textContent = "−";
    decBtn.setAttribute("aria-label", "Decrease");

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.className = "tv-step-btn";
    incBtn.textContent = "+";
    incBtn.setAttribute("aria-label", "Increase");

    input.parentNode.insertBefore(wrap, input);
    wrap.append(decBtn, input, incBtn);

    const stepBy = (delta) => {
      const step = parseFloat(input.step || "1") || 1;
      const cur = parseFloat(input.value || "0") || 0;
      const min = input.min !== "" ? parseFloat(input.min) : -Infinity;
      const max = input.max !== "" ? parseFloat(input.max) : Infinity;
      const next = Math.max(min, Math.min(max, cur + delta * step));
      input.value = String(next);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };

    decBtn.addEventListener("click", () => stepBy(-1));
    incBtn.addEventListener("click", () => stepBy(1));
  });
}

/**
 * Auto-hides `.top-bar` / `#hud` after 3.5s of idle playback in TV mode; reveals on any key/pointer input.
 */
export function bindTvPlayerAutoHide(selector = ".top-bar, #hud", idleMs = 3500) {
  if (!isTvMode()) return () => {};
  const bar = document.querySelector(selector);
  if (!bar) return () => {};

  let timer = null;
  const show = () => {
    bar.classList.remove("tv-hud-hidden");
    clearTimeout(timer);
    timer = setTimeout(() => {
      const modalOpen = document.querySelector("#status-overlay:not(.hidden), #overlay:not(.hidden)");
      const focusedInside = document.activeElement && bar.contains(document.activeElement);
      if (!modalOpen && !focusedInside) {
        bar.classList.add("tv-hud-hidden");
      }
    }, idleMs);
  };

  ["keydown", "pointerdown", "pointermove", "touchstart", "focusin"].forEach((evt) => {
    window.addEventListener(evt, show, { passive: true });
  });
  show();
  return show;
}

export function initStudioTvSupport(options = {}) {
  const tv = isTvMode();
  const app = isAppMode();
  if (tv) document.body.classList.add("studio-tv");
  if (app) document.body.classList.add("studio-app");

  const showHud = options.isPlayer ? bindTvPlayerAutoHide(options.hudSelector) : null;
  installDpadNavigation({
    ...options,
    onUserActivity: () => {
      if (showHud) showHud();
      if (options.onUserActivity) options.onUserActivity();
    },
  });
  if (!options.isPlayer) {
    enhanceNumericSteppersForTv();
  }
  return { tv, app };
}
