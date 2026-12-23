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

function fmtIntEn(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? "");
  return Math.round(num).toLocaleString("en-US");
}

function fmtPopEn(n) {
  const pop = Number(n);
  if (!Number.isFinite(pop)) return String(n ?? "");
  if (pop >= 1_000_000_000) return `~${(pop / 1_000_000_000).toFixed(2)} billion`;
  if (pop >= 1_000_000) return `~${(pop / 1_000_000).toFixed(1)} million`;
  return fmtIntEn(pop);
}

function fmtAreaEn(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? "");
  if (Number.isInteger(num) || num >= 10) return fmtIntEn(num);
  return num.toFixed(2);
}

function slugTag(s) {
  return String(s || "")
    .toLowerCase()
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

function cleanFallbackDescEn(desc) {
  return String(desc || "")
    .split(/\r?\n/)
    .filter((line) => {
      const l = line.toLowerCase();
      return (
        !l.includes("like and subscribe") &&
        !l.includes("subscribe for") &&
        !l.includes("#shorts") &&
        !l.includes("youtube")
      );
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const MATH_OPS_EN = {
  add: "Addition (+)",
  sub: "Subtraction (−)",
  mul: "Multiplication (×)",
  div: "Division (÷)",
  mixed: "Mixed Operations (+ − × ÷)",
  multi: "Multi-step Expressions",
  all: "All Operations (+ − × ÷)",
};

const MATH_LEVEL_EN = {
  easy: "Easy (Ages 4–6)",
  medium: "Medium (Ages 7–9)",
  hard: "Hard (Ages 9–12)",
};

const QUIZ_TOPIC_EN = {
  animals: { icon: "🐾", title: "Guess the Animals!", cta: "Which animal is your favorite? Comment below!" },
  colors: { icon: "🎨", title: "Learn Colors Quiz!", cta: "Which color did you spot first? Comment below!" },
  fruits: { icon: "🍓", title: "Learn Fruits & Count!", cta: "How many fruits did you count correctly? Comment below!" },
};

export function buildEnTemplate(job, channelHandle) {
  const tl = job.timeline || {};
  const meta = parseMetaTxt(job.metaText);
  const project = job.project;

  if (project === "world-countries" && tl.country) {
    const c = tl.country;
    const flag = c.flag || "🌍";
    const name = c.en || c.uz;
    const cap = c.capitalEn || c.capitalUz;
    const cont = c.continentEn || "";
    const reg = c.regionEn || "";
    const locLine = reg && reg.toLowerCase() !== cont.toLowerCase() ? `${cont} • ${reg}` : cont;
    const fact = c.factEn || c.factLeadEn || "";
    const popLine = c.popRank
      ? `${fmtPopEn(c.pop)} (#${c.popRank} in the world)`
      : fmtPopEn(c.pop);
    const areaLine = c.areaRank
      ? `${fmtAreaEn(c.area)} km² (#${c.areaRank} in the world)`
      : `${fmtAreaEn(c.area)} km²`;

    const countryTag = slugTag(c.en);
    const contTag = slugTag(c.continentEn);
    const hashtags = ["#countries", "#geography", countryTag && `#${countryTag}`, contTag && `#${contTag}`]
      .filter(Boolean);

    return {
      header: `${flag} <b>{{NAME}}</b>`,
      headerVars: { NAME: name },
      lines: [
        `🏛 Capital: {{CAP}}`,
        locLine ? `📍 {{LOC}}` : "",
        `👥 Population: {{POP}}`,
        `🗺 Area: {{AREA}}`,
      ].filter(Boolean),
      vars: { CAP: cap, LOC: locLine, POP: popLine, AREA: areaLine },
      factLabel: "💡 <b>Did you know?</b>",
      factText: fact,
      cta: "👇 Which country should we explore next? Drop a flag in the comments!",
      hashtags,
      footer: channelHandle,
    };
  }

  if (project === "math-quiz") {
    const isLong = tl.mode === "long";
    const durSec = Math.round(Number(tl.duration) || (isLong ? 180 : 15));
    const durLabel = durSec >= 60 ? `${Math.round(durSec / 60)}+ min` : `${durSec}s`;
    const opsLabel = MATH_OPS_EN[tl.opsArg] || MATH_OPS_EN.mixed;
    const lvlLabel = MATH_LEVEL_EN[tl.level] || MATH_LEVEL_EN.medium;
    const qCount = Array.isArray(tl.problems) ? tl.problems.length : 1;
    const firstQ = !isLong && tl.problems?.[0]?.questionText ? tl.problems[0].questionText : "";

    const title = isLong
      ? `🧮 <b>Math Quiz Challenge (${qCount} Problems)</b>`
      : `🧮 <b>Quick Math Challenge! (${durLabel})</b>`;

    const lines = [
      `📐 Operations: {{OPS}}`,
      `🎯 Level: {{LVL}}`,
      isLong ? `⏱ Duration: {{DUR}} • {{CNT}} questions` : `⏱ Duration: {{DUR}}`,
      firstQ ? `❓ Problem: <code>{{Q}}</code>` : "",
    ].filter(Boolean);

    return {
      header: title,
      headerVars: {},
      lines,
      vars: { OPS: opsLabel, LVL: lvlLabel, DUR: durLabel, CNT: String(qCount), Q: firstQ },
      factLabel: "",
      factText: "Can you solve it before the timer runs out? A, B, or C?",
      cta: "👇 Drop your answer in the comments!",
      hashtags: ["#math", "#mathquiz", "#brainteaser", "#learning"],
      footer: channelHandle,
    };
  }

  if (project === "kids-quiz") {
    const topic = tl.topic || "animals";
    const cfg = QUIZ_TOPIC_EN[topic] || QUIZ_TOPIC_EN.animals;
    const picks = Array.isArray(tl.picks) ? tl.picks : [];
    const names = picks.map((p) => p.enName || p.en || "").filter(Boolean);
    const shown = names.slice(0, 6);
    const listText =
      names.length > 6 ? `${shown.join(", ")} … (+${names.length - 6} more)` : shown.join(", ");

    return {
      header: `${cfg.icon} <b>${cfg.title}</b>`,
      headerVars: {},
      lines: [
        names.length ? `📋 Featured (${names.length}): {{LIST}}` : "",
        `👶 Interactive visual quiz designed for toddlers & early learners.`,
      ].filter(Boolean),
      vars: { LIST: listText },
      factLabel: "",
      factText: "",
      cta: `👇 ${cfg.cta}`,
      hashtags: [`#${topic}`, "#kidsquiz", "#earlylearning"],
      footer: channelHandle,
    };
  }

  if (project === "odd-one-out-3d") {
    const cat = getOddCatalogItem(tl.item);
    const itemName = cat?.nameEn || tl.item || "3D Objects";
    const totalObjs = (Number(tl.rows) || 5) * (Number(tl.cols) || 4);
    const durSec = Math.round(Number(tl.duration) || 15);

    return {
      header: `👀 <b>Spot the Odd One Out! (3D Eye Test)</b>`,
      headerVars: {},
      lines: [
        `🧩 Object: {{ITEM}} (${totalObjs} items)`,
        `⏱ Time limit: ${durSec}s — only ONE is slightly different!`,
      ],
      vars: { ITEM: itemName },
      factLabel: "",
      factText: "Look closely — the answer is revealed at the end of the video.",
      cta: "👇 How many seconds did it take you? Comment below!",
      hashtags: ["#spotthedifference", "#eyetest", "#3dpuzzle", "#visualquiz"],
      footer: channelHandle,
    };
  }

  if (project === "spot-difference") {
    const catScene = getSpotCatalogScene(tl.scene, job.videoPath);
    const durSec = Math.round(Number(tl.duration) || 15);
    const dc = Number(tl.diffCount) > 0 ? Number(tl.diffCount) : null;
    const diffPhrase = dc ? `All ${dc} Differences` : "All Differences";
    const diffLine = dc ? `exactly ${dc} hidden differences` : "hidden differences";
    const sceneName = tl.sourcePack
      ? ""
      : tl.sceneTitle?.en || catScene?.title?.en || tl.sceneTitle?.uz || catScene?.title?.uz || "";

    return {
      header: `🔎 <b>Can You Spot ${diffPhrase} in ${durSec}s?</b>`,
      headerVars: {},
      lines: [
        sceneName ? `🖼 Scene: {{SCENE}}` : "",
        `⏱ Time limit: ${durSec} seconds — there are ${diffLine}!`,
      ].filter(Boolean),
      vars: { SCENE: sceneName },
      factLabel: "",
      factText: "Answers are NOT shown in the video — challenge your eyes!",
      cta: "👇 How many did you find? Comment below!",
      hashtags: ["#spotthedifference", "#findthedifference", "#eyetest", "#brainteaser"],
      footer: channelHandle,
    };
  }

  if (project === "counting-train") {
    const fromN = tl.from ?? 0;
    const toN = tl.to ?? 10;
    const stepN = tl.step ?? 1;
    const stepText = stepN > 1 ? ` (by ${stepN}s)` : "";

    return {
      header: `🚂 <b>Counting Train: ${fromN} to ${toN}${stepText}</b>`,
      headerVars: {},
      lines: [
        `🔢 Cheerful number learning ride for kids.`,
        `👶 Count aloud together with every train car!`,
      ],
      vars: {},
      factLabel: "",
      factText: "",
      cta: "👇 Which number range should we make next?",
      hashtags: ["#counting", "#numbers", "#kidslearning"],
      footer: channelHandle,
    };
  }

  if (project === "map-facts") {
    const seenFact = new Set();
    const badges = [];
    for (const c of Array.isArray(tl.cues) ? tl.cues : []) {
      const b = c.badge || "";
      const m = b.match(/^FACT\s+(\d+)/i);
      if (!m || seenFact.has(m[1])) continue;
      seenFact.add(m[1]);
      badges.push(b);
    }
    const summary = badges.length
      ? badges.slice(0, 5).map((b) => `• ${b}`).join("\n")
      : "Discover 5 surprising geography, Silk Road, energy, and gold facts about Uzbekistan!";
    return {
      header: `🇺🇿 <b>5 Wild Facts About Uzbekistan</b>`,
      headerVars: {},
      lines: [],
      vars: {},
      factLabel: "",
      factText: summary,
      cta: "👇 Which fact surprised you the most?",
      hashtags: ["#uzbekistan", "#mapfacts", "#geography", "#facts"],
      footer: channelHandle,
    };
  }

  if (project === "road-rules") {
    const skip = new Set(["hook", "problem", "recap", "ending", "outro"]);
    const scenes = Array.isArray(tl.cues)
      ? [...new Set(tl.cues.map((c) => c.scene).filter((s) => s && !skip.has(s)))]
      : [];
    const sceneText = scenes.length
      ? `Covered zones: ${scenes.join(", ").replace(/_/g, " ")}.`
      : "5 places where overtaking is strictly forbidden — memorize them in 1 minute!";
    return {
      header: `🚗 <b>5 Places Where Overtaking Is Forbidden</b>`,
      headerVars: {},
      lines: [],
      vars: {},
      factLabel: "",
      factText: sceneText,
      cta: "👇 Did you know all 5 rules? Share with a driver!",
      hashtags: ["#roadrules", "#drivingsafety", "#trafficrules"],
      footer: channelHandle,
    };
  }

  const fallbackTitle = String(meta.title || "Did You Know?").replace(/#[^\s]+/g, "").trim();
  const fallbackBody = cleanFallbackDescEn(meta.desc);
  return {
    header: `🎬 <b>{{TITLE}}</b>`,
    headerVars: { TITLE: fallbackTitle },
    lines: [],
    vars: {},
    factLabel: "",
    factText: fallbackBody,
    cta: "👇 Share your thoughts in the comments!",
    hashtags: ["#didyouknow", "#facts"],
    footer: channelHandle,
  };
}
