import { createOddOneOut3DScene } from "./scene.js";
import catalog from "../data/catalog.json";
import timelineData from "../assets/timeline.json";
import audioUrl from "../assets/audio.mp3?url";
import { bindPreviewStageFit, mountProtectedLoopHud } from "../../../shared/browserGuard.js";
import { resolveStudioLang, setStudioLang } from "../../../shared/studioLang.js";

const params = new URLSearchParams(window.location.search);
const isExport = params.get("export") === "1";
const isKeyframes = params.get("keyframes") === "1";

if (isExport) {
  document.body.classList.add("export-mode");
}

const stageWrap = document.getElementById("stage-wrap");
const stage = document.getElementById("stage");
const canvas = document.getElementById("scene-canvas");

if (isExport) {
  bindPreviewStageFit(stage, stageWrap, true);
}

const initW = isExport ? 1080 : Math.max(1, stageWrap?.clientWidth || window.innerWidth);
const initH = isExport ? 1920 : Math.max(1, stageWrap?.clientHeight || window.innerHeight);
const initDpr = isExport ? 1 : Math.min(window.devicePixelRatio || 1, 2);

const runtimeTimeline = { ...timelineData };
const queryItem = params.get("item");
const queryDiff = params.get("diff");
const queryLang = params.get("lang");
const queryText = params.get("text");

if (!isExport) {
  const lang = resolveStudioLang(params);
  runtimeTimeline.lang = lang;

  const targetItem = queryItem && catalog.items[queryItem] ? queryItem : runtimeTimeline.item;
  const itemSpec = catalog.items[targetItem] || catalog.items.caps;

  if (queryItem && catalog.items[queryItem]) {
    runtimeTimeline.item = targetItem;
    runtimeTimeline.surface = itemSpec.surface;
    runtimeTimeline.cols = itemSpec.cols;
    runtimeTimeline.rows = itemSpec.rows;
    runtimeTimeline.oddIndex = Math.floor((itemSpec.cols * itemSpec.rows) / 2);
    runtimeTimeline.diffType =
      queryDiff && itemSpec.diffs.some((d) => d.id === queryDiff) ? queryDiff : itemSpec.diffs[0].id;
  } else if (queryDiff && itemSpec.diffs.some((d) => d.id === queryDiff)) {
    runtimeTimeline.diffType = queryDiff;
  }

  if (queryText !== null) {
    runtimeTimeline.revealLabel = queryText;
  } else {
    const matched = itemSpec.diffs.find((d) => d.id === runtimeTimeline.diffType) || itemSpec.diffs[0];
    runtimeTimeline.revealLabel = matched[lang] || matched.en;
  }
}

let sceneCtrl = null;
let sceneError = null;
try {
  sceneCtrl = createOddOneOut3DScene({
    canvas,
    timeline: runtimeTimeline,
    width: initW,
    height: initH,
    pixelRatio: initDpr,
    hideProgressBar: isKeyframes,
  });
} catch (err) {
  sceneError = err;
  console.error("Failed to initialize Odd One Out 3D WebGL scene:", err);
}

window.__DURATION = runtimeTimeline.duration;
window.__renderAt = (t) => sceneCtrl?.renderAt(t);

if (isExport) {
  if (sceneError) throw sceneError;
  sceneCtrl.renderAt(0);
  window.__READY = true;
} else {
  const itemSelect = document.getElementById("item-select");
  const diffSelect = document.getElementById("diff-select");
  const langSelect = document.getElementById("lang-select");
  const isEn = runtimeTimeline.lang === "en";
  const hubBackLink = document.querySelector("#hud a.hub-back");
  const toggleBtn = document.getElementById("toggle-play");
  const restartBtn = document.getElementById("restart");
  if (hubBackLink) hubBackLink.textContent = isEn ? "← Categories" : "← Kategoriyalar";
  if (toggleBtn) toggleBtn.textContent = isEn ? "Play with Audio" : "Ovoz bilan ijro";
  if (restartBtn) restartBtn.textContent = isEn ? "Restart" : "Qayta";

  if (itemSelect && diffSelect && langSelect) {
    Object.entries(catalog.items).forEach(([id, spec], idx) => {
      const opt = document.createElement("option");
      opt.value = id;
      const label = isEn ? spec.nameEn || id : spec.nameUz || id;
      opt.textContent = `${idx + 1}. ${label} (${id})`;
      if (id === runtimeTimeline.item) opt.selected = true;
      itemSelect.appendChild(opt);
    });

    const activeSpec = catalog.items[runtimeTimeline.item] || catalog.items.caps;
    activeSpec.diffs.forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d.id;
      opt.textContent = d.id;
      if (d.id === runtimeTimeline.diffType) opt.selected = true;
      diffSelect.appendChild(opt);
    });

    langSelect.value = runtimeTimeline.lang === "en" ? "en" : "uz";

    const navigateSelection = (nextItem, nextDiff, nextLang) => {
      setStudioLang(nextLang);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set("item", nextItem);
      if (nextDiff) nextUrl.searchParams.set("diff", nextDiff);
      else nextUrl.searchParams.delete("diff");
      nextUrl.searchParams.set("lang", nextLang);
      window.location.assign(nextUrl.toString());
    };

    itemSelect.addEventListener("change", () => {
      const newSpec = catalog.items[itemSelect.value];
      const firstDiff = newSpec?.diffs?.[0]?.id || "";
      navigateSelection(itemSelect.value, firstDiff, langSelect.value);
    });
    diffSelect.addEventListener("change", () => {
      navigateSelection(itemSelect.value, diffSelect.value, langSelect.value);
    });
    langSelect.addEventListener("change", () => {
      navigateSelection(itemSelect.value, diffSelect.value, langSelect.value);
    });
  }

  if (sceneError) {
    const errBox = document.createElement("div");
    errBox.style.cssText =
      "position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:48px;background:rgba(13,16,22,0.92);color:#f8fafc;font-size:32px;font-weight:700;text-align:center;";
    errBox.textContent = `3D WebGL error: ${sceneError.message || sceneError}`;
    stage.appendChild(errBox);
  } else {
    let lastT = 0;
    const syncViewportSize = () => {
      if (!sceneCtrl) return;
      const w = Math.max(1, stageWrap?.clientWidth || window.innerWidth);
      const h = Math.max(1, stageWrap?.clientHeight || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sceneCtrl.resize(w, h, dpr);
      sceneCtrl.renderAt(lastT);
    };
    window.addEventListener("resize", syncViewportSize);
    if (stageWrap && typeof ResizeObserver !== "undefined") {
      new ResizeObserver(syncViewportSize).observe(stageWrap);
    }

    mountProtectedLoopHud({
      audioUrl,
      sessionLabel: "ODD3D",
      lang: runtimeTimeline.lang,
      duration: runtimeTimeline.duration,
      updateAt: (t) => {
        lastT = t;
        sceneCtrl.renderAt(t);
      },
    });
  }
}
