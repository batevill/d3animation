import fs from "node:fs";
import path from "node:path";
import { ROOT_DIR } from "../config.mjs";

let spotCatalogCache = null;
function getSpotCatalogScene(sceneId, videoPath = "") {
  if (!spotCatalogCache) {
    try {
      const p = path.join(ROOT_DIR, "projects", "spot-difference", "data", "catalog.json");
      spotCatalogCache = JSON.parse(fs.readFileSync(p, "utf8")).scenes || [];
    } catch {
      spotCatalogCache = [];
    }
  }
  let sid = sceneId;
  if (!sid && videoPath) {
    const base = path.basename(videoPath);
    const mTime = base.match(/^spot_\d{8}_\d{6}_([a-z0-9_]+)\./i);
    const mOld = base.match(/^spot_([a-z0-9_]+?)_s\d+/i);
    if (mTime) sid = mTime[1];
    else if (mOld) sid = mOld[1];
  }
  return spotCatalogCache.find((s) => s.id === sid) || null;
}

let oddCatalogCache = null;
function getOddCatalogItem(itemId) {
  if (!oddCatalogCache) {
    try {
      const p = path.join(ROOT_DIR, "projects", "odd-one-out-3d", "data", "catalog.json");
      oddCatalogCache = JSON.parse(fs.readFileSync(p, "utf8")).items || {};
    } catch {
      oddCatalogCache = {};
    }
  }
  return oddCatalogCache[itemId] || null;
}

function fmtIntUz(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? "");
  return Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function fmtAreaUz(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? "");
  if (Number.isInteger(num) || num >= 10) return fmtIntUz(num);
  return num.toFixed(2);
}

function cleanUzApostrophes(text) {
  return String(text || "")
    .replace(/([OoGg])['ʻʼ`]/g, "$1‘")
    .replace(/['’]/g, "‘");
}

function slugTag(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/['ʻʼ’‘]/g, "")
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function parseMetaTxt(metaText) {
  const raw = String(metaText || "");
  const getSection = (name) => {
    const re = new RegExp(`===\\s*${name}\\s*===\\s*([\\s\\S]*?)(?=\\n===|$)`, "i");
    const m = raw.match(re);
    return m ? m[1].trim() : "";
  };
  return {
    title: getSection("TITLE"),
    desc: getSection("DESCRIPTION"),
    tags: getSection("TAGS"),
  };
}

function cleanFallbackDescUz(desc) {
  return cleanUzApostrophes(desc)
    .split(/\r?\n/)
    .filter((line) => {
      const l = line.toLowerCase();
      return (
        !l.includes("obuna bo") &&
        !l.includes("layk bosing") &&
        !l.includes("#shorts") &&
        !l.includes("youtube")
      );
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const MATH_OPS_UZ = {
  add: "Qo‘shish (+)",
  sub: "Ayirish (−)",
  mul: "Ko‘paytirish (×)",
  div: "Bo‘lish (÷)",
  mixed: "Aralash amallar (+ − × ÷)",
  multi: "Ko‘p amalli misollar",
  all: "Barcha amallar (+ − × ÷)",
};

const MATH_LEVEL_UZ = {
  easy: "Oson (4–6 yosh)",
  medium: "O‘rta (7–9 yosh)",
  hard: "Qiyin (9–12 yosh)",
};

const QUIZ_TOPIC_UZ = {
  animals: { icon: "🐾", title: "Hayvonlarni toping!", cta: "Qaysi hayvon bolangizga ko‘proq yoqdi? Izohda yozing!" },
  colors: { icon: "🎨", title: "Ranglarni o‘rganamiz!", cta: "Qaysi rangni birinchi topdingiz? Izohda yozing!" },
  fruits: { icon: "🍓", title: "Mevalarni toping va sanang!", cta: "Nechta mevani to‘g‘ri sanadingiz? Izohda yozing!" },
};

export function buildUzTemplate(job, channelHandle) {
  const tl = job.timeline || {};
  const meta = parseMetaTxt(job.metaText);
  const project = job.project;

  if (project === "world-countries" && tl.country) {
    const c = tl.country;
    const flag = c.flag || "🌍";
    const name = cleanUzApostrophes(c.uz || c.en);
    const cap = cleanUzApostrophes(c.capitalUz || c.capitalEn);
    const cont = cleanUzApostrophes(c.continentUz || "");
    const reg = cleanUzApostrophes(c.regionUz || "");
    const locLine = reg && reg.toLowerCase() !== cont.toLowerCase() ? `${cont} • ${reg}` : cont;
    const fact = cleanUzApostrophes(c.factUz || "");
    const popLine = c.popRank
      ? `${fmtIntUz(c.pop)} kishi (dunyoda ${c.popRank}-o‘rin)`
      : `${fmtIntUz(c.pop)} kishi`;
    const areaLine = c.areaRank
      ? `${fmtAreaUz(c.area)} km² (dunyoda ${c.areaRank}-o‘rin)`
      : `${fmtAreaUz(c.area)} km²`;

    const countryTag = slugTag(c.uz || c.en);
    const contTag = slugTag(c.continentUz);
    const hashtags = ["#dunyo_davlatlari", "#geografiya", countryTag && `#${countryTag}`, contTag && `#${contTag}`]
      .filter(Boolean);

    return {
      header: `${flag} <b>{{NAME}}</b>`,
      headerVars: { NAME: name },
      lines: [
        `🏛 Poytaxti: {{CAP}}`,
        locLine ? `📍 {{LOC}}` : "",
        `👥 Aholisi: {{POP}}`,
        `🗺 Maydoni: {{AREA}}`,
      ].filter(Boolean),
      vars: { CAP: cap, LOC: locLine, POP: popLine, AREA: areaLine },
      factLabel: "💡 <b>Bilasizmi?</b>",
      factText: fact,
      cta: "👇 Keyingi qaysi davlat haqida video chiqaraylik? Izohda yozing!",
      hashtags,
      footer: channelHandle,
    };
  }

  if (project === "math-quiz") {
    const isLong = tl.mode === "long";
    const durSec = Math.round(Number(tl.duration) || (isLong ? 180 : 15));
    const durLabel = durSec >= 60 ? `${Math.round(durSec / 60)}+ daqiqa` : `${durSec} soniya`;
    const opsLabel = MATH_OPS_UZ[tl.opsArg] || MATH_OPS_UZ.mixed;
    const lvlLabel = MATH_LEVEL_UZ[tl.level] || MATH_LEVEL_UZ.medium;
    const qCount = Array.isArray(tl.problems) ? tl.problems.length : 1;
    const firstQ = !isLong && tl.problems?.[0]?.questionText ? tl.problems[0].questionText : "";

    const title = isLong
      ? `🧮 <b>Matematika Viktorinasi (${qCount} ta misol)</b>`
      : `🧮 <b>Matematikani Tekshiring! (${durLabel})</b>`;

    const lines = [
      `📐 Amallar: {{OPS}}`,
      `🎯 Daraja: {{LVL}}`,
      isLong ? `⏱ Davomiyligi: {{DUR}} • {{CNT}} ta savol` : `⏱ Davomiyligi: {{DUR}}`,
      firstQ ? `❓ Misol: <code>{{Q}}</code>` : "",
    ].filter(Boolean);

    return {
      header: title,
      headerVars: {},
      lines,
      vars: { OPS: opsLabel, LVL: lvlLabel, DUR: durLabel, CNT: String(qCount), Q: firstQ },
      factLabel: "",
      factText: "Javobni videoda ko‘rishdan oldin o‘ylab ko‘ring — A, B yoki C?",
      cta: "👇 Javobingizni izohda yozib qoldiring!",
      hashtags: ["#matematika", "#viktorina", "#mantiq", "#bolalar_uchun"],
      footer: channelHandle,
    };
  }

  if (project === "kids-quiz") {
    const topic = tl.topic || "animals";
    const cfg = QUIZ_TOPIC_UZ[topic] || QUIZ_TOPIC_UZ.animals;
    const picks = Array.isArray(tl.picks) ? tl.picks : [];
    const names = picks
      .map((p) => cleanUzApostrophes(p.uzName || p.uz || p.en || ""))
      .filter(Boolean);
    const shown = names.slice(0, 6);
    const listText =
      names.length > 6 ? `${shown.join(", ")} … (+${names.length - 6} ta)` : shown.join(", ");

    return {
      header: `${cfg.icon} <b>${cfg.title}</b>`,
      headerVars: {},
      lines: [
        names.length ? `📋 Mavjud (${names.length} ta): {{LIST}}` : "",
        `👶 Maktabgacha va boshlang‘ich yoshdagi bolalar uchun foydali video-viktorina.`,
      ].filter(Boolean),
      vars: { LIST: listText },
      factLabel: "",
      factText: "",
      cta: `👇 ${cfg.cta}`,
      hashtags: [`#${topic}`, "#bolalar_uchun", "#oyin_orqali_organish"],
      footer: channelHandle,
    };
  }

  if (project === "odd-one-out-3d") {
    const cat = getOddCatalogItem(tl.item);
    const itemName = cleanUzApostrophes(cat?.nameUz || tl.item || "Predmet");
    const totalObjs = (Number(tl.rows) || 5) * (Number(tl.cols) || 4);
    const durSec = Math.round(Number(tl.duration) || 15);

    return {
      header: `👀 <b>Farqlisini Toping! (3D Ko‘z Sinovi)</b>`,
      headerVars: {},
      lines: [
        `🧩 Predmet: {{ITEM}} (${totalObjs} ta obyekt)`,
        `⏱ Vaqt: ${durSec} soniya — faqat bittasi boshqacha!`,
      ],
      vars: { ITEM: itemName },
      factLabel: "",
      factText: "Diqqat bilan qarang: javob videoning oxirida ochiladi.",
      cta: "👇 Necha soniyada topdingiz? Izohda yozing!",
      hashtags: ["#farqlisini_top", "#koz_sinovi", "#3d_boshqotirma", "#diqqat"],
      footer: channelHandle,
    };
  }

  if (project === "spot-difference") {
    const catScene = getSpotCatalogScene(tl.scene, job.videoPath);
    const durSec = Math.round(Number(tl.duration) || 15);
    const dc = Number(tl.diffCount) > 0 ? Number(tl.diffCount) : null;
    const diffPhrase = dc ? `${dc} ta farqni` : "barcha farqlarni";
    const diffCountLine = dc ? `aniq ${dc} ta farq bor` : "bir nechta yashirin farq bor";
    const sceneName = tl.sourcePack
      ? ""
      : cleanUzApostrophes(tl.sceneTitle?.uz || catScene?.title?.uz || tl.sceneTitle?.en || catScene?.title?.en || "");

    return {
      header: `🔎 <b>${durSec} soniyada ${diffPhrase} topa olasizmi?</b>`,
      headerVars: {},
      lines: [
        sceneName ? `🖼 Mavzu: {{SCENE}}` : "",
        `⏱ Vaqt: ${durSec} soniya — ikkala rasm orasida ${diffCountLine}!`,
      ].filter(Boolean),
      vars: { SCENE: sceneName },
      factLabel: "",
      factText: "Javoblar videoda ko‘rsatilmaydi — barchasini o‘zingiz topishga harakat qiling!",
      cta: "👇 Nechtasini topdingiz? Izohda yozing!",
      hashtags: ["#farqni_top", "#diqqat_sinovi", "#boshqotirma", "#koz_sinovi"],
      footer: channelHandle,
    };
  }

  if (project === "counting-train") {
    const fromN = tl.from ?? 0;
    const toN = tl.to ?? 10;
    const stepN = tl.step ?? 1;
    const stepText = stepN > 1 ? ` (${stepN} qadam bilan)` : "";

    return {
      header: `🚂 <b>Sonlar Poyezdi: ${fromN} dan ${toN} gacha${stepText}</b>`,
      headerVars: {},
      lines: [
        `🔢 Bolalar uchun quvnoq sanash mashg‘uloti.`,
        `👶 2–6 yoshli bolalar bilan birga baland ovozda sanang!`,
      ],
      vars: {},
      factLabel: "",
      factText: "",
      cta: "👇 Keyingi qaysi sonlar oralig‘ini chiqaraylik?",
      hashtags: ["#sonlar_poyezdi", "#sanash", "#bolalar_uchun"],
      footer: channelHandle,
    };
  }

  // map-facts / road-rules / fallback
  const fallbackTitle = cleanUzApostrophes(meta.title || "Qiziqarli Video Fakt").replace(/#[^\s]+/g, "").trim();
  const fallbackBody = cleanFallbackDescUz(meta.desc);
  return {
    header: `🎬 <b>{{TITLE}}</b>`,
    headerVars: { TITLE: fallbackTitle },
    lines: [],
    vars: {},
    factLabel: "",
    factText: fallbackBody,
    cta: "👇 Fikringizni izohda qoldiring!",
    hashtags: ["#bilasizmi", "#faktlar"],
    footer: channelHandle,
  };
}
