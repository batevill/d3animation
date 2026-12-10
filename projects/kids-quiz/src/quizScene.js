/**
 * Deterministic 1080x1920 Kids Color Quiz Scene Renderer (Node Skia + Browser).
 * Zero Math.random() calls; all variation comes from timeline.json.
 */
import {
  FONT_FAMILY,
  clamp01,
  drawCelebrationBurst,
  drawMiniStar,
  drawOutlinedText,
  drawWrappedPill,
  easeOutBack,
  lerpHex,
} from "../../../shared/canvasHelpers.js";
import { drawColorProp } from "./props/colorProps.js";
import { renderNatureScene } from "./natureScenes.js";

export function renderCalmQuizBackdrop(ctx, t, accentHex = null, tintStrength = 0, sceneId = "mountain_river") {
  renderNatureScene(ctx, t, sceneId, accentHex, tintStrength);
}

function drawChannelBadge(ctx, W, H, sc, label = "TinyMind123") {
  ctx.save();
  const fontSize = Math.round(18 * sc);
  ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
  const textW = ctx.measureText(label).width;
  const starR = 8 * sc;
  const padX = 14 * sc;
  const gap = 8 * sc;
  const h = 36 * sc;
  const w = padX * 2 + starR * 2 + gap + textW;
  const x = W / 2 - w / 2;
  const cy = H * 0.068;
  const y = cy - h / 2;

  ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 2.2 * sc;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();

  drawMiniStar(ctx, x + padX + starR, cy, starR, starR * 0.46, 0, "#ffd43b", "#0f172a");
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + padX + starR * 2 + gap, cy + 1);
  ctx.restore();
}

function drawPaletteStrip(ctx, W, H, sc, picks, unlockedCount, activeIdx, t) {
  if (!picks || picks.length === 0) return;
  const count = picks.length;
  const dotR = (count > 7 ? 20 : count > 5 ? 24 : 28) * sc;
  const gap = Math.min((W - 140) / count, (count > 7 ? 64 : 84) * sc);
  const y = H * 0.138;

  picks.forEach((p, idx) => {
    const x = W / 2 + (idx - (count - 1) / 2) * gap;
    const isUnlocked = idx < unlockedCount;
    const isCurrent = idx === activeIdx;

    ctx.save();
    ctx.translate(x, y);
    if (isCurrent && !isUnlocked) {
      const pulse = 1 + Math.sin(t * 6) * 0.08;
      ctx.scale(pulse, pulse);
    }

    if (isUnlocked) {
      ctx.fillStyle = p.fill;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4 * sc;
      ctx.beginPath();
      ctx.arc(0, 0, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2 * sc;
      ctx.stroke();

      // Gloss dot
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.arc(-dotR * 0.28, -dotR * 0.28, dotR * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isCurrent ? "rgba(255, 255, 255, 0.55)" : "rgba(255, 255, 255, 0.28)";
      ctx.strokeStyle = isCurrent ? "#ffd43b" : "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = (isCurrent ? 4 : 2.5) * sc;
      ctx.beginPath();
      ctx.arc(0, 0, dotR * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawCountdownRing(ctx, cx, cy, stageR, sc, progress01, t) {
  const rem = clamp01(1 - progress01);
  const countNum = Math.max(1, Math.min(3, Math.ceil(rem * 3)));
  const startAng = -Math.PI / 2;
  const endAng = startAng + Math.PI * 2 * rem;

  // Outer timer arc around stage
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 14 * sc;
  ctx.beginPath();
  ctx.arc(cx, cy, stageR + 18 * sc, 0, Math.PI * 2);
  ctx.stroke();

  if (rem > 0.01) {
    ctx.strokeStyle = "#ffd43b";
    ctx.lineWidth = 14 * sc;
    ctx.beginPath();
    ctx.arc(cx, cy, stageR + 18 * sc, startAng, endAng);
    ctx.stroke();
  }

  // Top-right 3..2..1 floating pill badge
  const bx = cx + stageR * 0.76;
  const by = cy - stageR * 0.76;
  const pulse = 1 + Math.sin(t * 10) * 0.06;
  ctx.translate(bx, by);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = "#ff922b";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5 * sc;
  ctx.beginPath();
  ctx.arc(0, 0, 42 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(46 * sc)}px ${FONT_FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(countNum), 0, 2 * sc);
  ctx.restore();
}

function drawHookStage(ctx, W, H, sc, t, timeline, item) {
  const picks = timeline.picks || [];
  const centerY = H * 0.46;
  const cx = W * 0.49;

  // Orbiting bright color paint dots around mystery badge
  const orbitR = 200 * sc;
  for (let i = 0; i < picks.length; i++) {
    const a = (i / Math.max(1, picks.length)) * Math.PI * 2 + t * 1.1;
    const dx = cx + Math.cos(a) * orbitR;
    const dy = centerY + Math.sin(a) * (orbitR * 0.78);
    ctx.save();
    ctx.fillStyle = picks[i].fill;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5 * sc;
    ctx.beginPath();
    ctx.arc(dx, dy, 36 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const bounce = easeOutBack(clamp01((t - item.start) / 0.35));
  ctx.save();
  ctx.translate(cx, centerY);
  ctx.scale(bounce, bounce);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6 * sc;
  ctx.beginPath();
  ctx.arc(0, 0, 128 * sc, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawOutlinedText(ctx, "?", 0, 6 * sc, 150 * sc, "#ff922b", "#7c2d12");
  ctx.restore();

  const msg = item.display || (timeline.lang === "en" ? "What colors will we find?" : "Bugun qaysi ranglarni topamiz?");
  drawWrappedPill(ctx, W * 0.49, H * 0.24, msg, "#0f172a", "#ffffff", "#ffd43b", Math.round(34 * sc), W * 0.82);
}

function drawFinaleStage(ctx, W, H, sc, t, timeline, item) {
  const picks = timeline.picks || [];
  const n = picks.length;
  const cols = n <= 4 ? 2 : n <= 6 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const gridTop = H * 0.26;
  const gridBot = H * 0.67;
  const cellW = (W * 0.80) / cols;
  const cellH = (gridBot - gridTop) / Math.max(1, rows);
  const cardR = Math.min(cellW, cellH) * 0.39;

  // Highlight whichever color is currently spoken in recap cues
  const cues = item.cues || [];
  const activeCue = cues.find((c) => t >= c.start && t <= c.end);

  picks.forEach((p, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const itemsInRow = row === rows - 1 ? n - row * cols : cols;
    const rowOffset = (cols - itemsInRow) * cellW * 0.5;
    const cx = W * 0.10 + rowOffset + (col + 0.5) * cellW;
    const cy = gridTop + (row + 0.5) * cellH;

    const isSpoken = activeCue ? activeCue.colorIndex === idx : false;
    const pop = isSpoken ? 1.14 + Math.sin(t * 14) * 0.04 : 1 + Math.sin(t * 3 + idx) * 0.025;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);

    ctx.fillStyle = p.colorId === "white" ? "#e0f2fe" : "#ffffff";
    ctx.strokeStyle = isSpoken ? "#ffd43b" : p.fill;
    ctx.lineWidth = (isSpoken ? 8 : 5) * sc;
    ctx.beginPath();
    ctx.arc(0, 0, cardR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(0, -cardR * 0.06);
    const propScale = (cardR * 0.68) / 140;
    ctx.scale(propScale, propScale);
    drawColorProp(ctx, p.propId, p, "revealed", 1, t + idx * 0.4);
    ctx.restore();

    const lbl = timeline.lang === "en" ? p.en.toUpperCase() : p.uz.toUpperCase();
    drawWrappedPill(ctx, 0, cardR + 18 * sc, lbl, p.fill, p.colorId === "yellow" || p.colorId === "white" ? "#0f172a" : "#ffffff", "#0f172a", Math.round(22 * sc), cellW * 0.92);
    ctx.restore();
  });

  if (item.kind === "outro") {
    const msg = timeline.lang === "en" ? "GREAT JOB!" : "BARAKALLA!";
    drawCelebrationBurst(ctx, W * 0.49, H * 0.48, sc, t - item.start, "#ffd43b");
    drawWrappedPill(ctx, W * 0.49, H * 0.76, msg, "#22c55e", "#ffffff", "#ffffff", Math.round(44 * sc), W * 0.78, "party");
  } else {
    const recapMsg = timeline.lang === "en" ? "LOOK AT ALL THE COLORS!" : "RANGLARNI TAKRORLAYMIZ!";
    drawWrappedPill(ctx, W * 0.49, H * 0.76, recapMsg, "#0f172a", "#ffd43b", "#ffffff", Math.round(30 * sc), W * 0.80, "star", t * 1.5);
  }
}

/**
 * Main deterministic frame renderer for Learn Colors quiz video.
 */
export function renderQuizFrame(ctx, t, timeline) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));

  const items = timeline?.items || [];
  const picks = timeline?.picks || [];
  let active = items.find((it) => t >= it.start && t <= it.end);
  if (!active && items.length > 0) {
    active = [...items].reverse().find((it) => t >= it.start) || items[0];
  }

  // Determine how many colors are already unlocked
  let unlockedCount = 0;
  let activeColorIdx = -1;
  let tintColor = null;
  let tintStrength = 0;

  if (active) {
    if (active.kind === "finale" || active.kind === "outro") {
      unlockedCount = picks.length;
    } else if (typeof active.colorIndex === "number") {
      activeColorIdx = active.colorIndex;
      const revealedNow = active.kind === "reveal_fill" || active.kind === "reinforce";
      unlockedCount = active.colorIndex + (revealedNow ? 1 : 0);
      if (revealedNow) {
        const pick = picks[active.colorIndex];
        tintColor = pick?.fill || null;
        tintStrength = active.kind === "reveal_fill" ? clamp01((t - active.start) / 0.6) : 1;
      }
    }
  }

  const sceneId = timeline?.sceneId || "mountain_river";
  renderCalmQuizBackdrop(ctx, t, tintColor, tintStrength, sceneId);
  drawChannelBadge(ctx, W, H, sc);
  drawPaletteStrip(ctx, W, H, sc, picks, unlockedCount, activeColorIdx, t);

  if (!active) return;

  if (active.kind === "hook") {
    drawHookStage(ctx, W, H, sc, t, timeline, active);
    return;
  }

  if (active.kind === "finale" || active.kind === "outro") {
    drawFinaleStage(ctx, W, H, sc, t, timeline, active);
    return;
  }

  const pick = picks[active.colorIndex] || picks[0];
  if (!pick) return;

  const cx = W * 0.49;
  const centerY = H * 0.455;
  const stageR = 212 * sc;
  const localT = Math.max(0, t - active.start);

  // Top question / clue / reveal banner
  let bannerText = active.display || "";
  let bannerBg = "#0f172a";
  let bannerFg = "#ffffff";
  let bannerBorder = "#ffd43b";
  if (active.kind === "question_wait") {
    bannerBg = "#1e3a8a";
    bannerBorder = "#ffffff";
  } else if (active.kind === "reveal_fill" || active.kind === "reinforce") {
    bannerBg = pick.fill;
    bannerFg = pick.colorId === "yellow" || pick.colorId === "white" ? "#0f172a" : "#ffffff";
    bannerBorder = "#ffffff";
  }
  drawWrappedPill(ctx, cx, H * 0.23, bannerText, bannerBg, bannerFg, bannerBorder, Math.round(30 * sc), W * 0.82);

  // Always show the prop in full color so kids clearly see which color is being asked
  const isRevealed = active.kind === "reveal_fill" || active.kind === "reinforce";
  let stageScale = 1;
  if (active.kind === "intro_clue") {
    stageScale = easeOutBack(clamp01(localT / 0.35));
  } else if (active.kind === "question_wait") {
    stageScale = 1 + Math.sin(t * 4.5) * 0.025;
  } else if (active.kind === "reveal_fill") {
    const popT = clamp01(localT / 0.45);
    stageScale = 1 + Math.sin(popT * Math.PI) * 0.11 + Math.sin(t * 6) * 0.02;
  } else {
    stageScale = 1 + Math.sin(t * 5) * 0.035;
  }

  // Stage spotlight card (soft 3D drop shadow + pastel inner rim)
  ctx.save();
  ctx.translate(cx, centerY);
  ctx.scale(stageScale, stageScale);

  ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
  ctx.beginPath();
  ctx.arc(0, 14 * sc, stageR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pick.colorId === "white" ? "#dbeafe" : "#ffffff";
  ctx.strokeStyle = isRevealed ? (pick.fill === "#ffffff" ? "#38bdf8" : pick.fill) : "#e2e8f0";
  ctx.lineWidth = (isRevealed ? 9 : 7) * sc;
  ctx.beginPath();
  ctx.arc(0, 0, stageR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = isRevealed ? pick.bgTint : "rgba(226, 232, 240, 0.55)";
  ctx.lineWidth = 4 * sc;
  ctx.beginPath();
  ctx.arc(0, 0, stageR - 12 * sc, 0, Math.PI * 2);
  ctx.stroke();

  // Draw the colored vector prop centered inside spotlight
  const propScale = sc * 1.20;
  ctx.scale(propScale, propScale);
  drawColorProp(ctx, pick.propId, pick, "revealed", 1, t);
  ctx.restore();

  // Countdown ring during question_wait
  if (active.kind === "question_wait") {
    const qProg = clamp01((t - active.start) / Math.max(0.4, active.end - active.start));
    drawCountdownRing(ctx, cx, centerY, stageR, sc, qProg, t);
  }

  // Celebration confetti right when answer is revealed
  if (active.kind === "reveal_fill") {
    drawCelebrationBurst(ctx, cx, centerY, sc, localT, pick.fill);
  }

  // Bottom Word Card (above Shorts chrome safe margin y <= 0.77)
  const wordY = H * 0.675;
  if (active.kind === "intro_clue" || active.kind === "question_wait") {
    const qPulse = 1 + Math.sin(t * 7) * 0.05;
    ctx.save();
    ctx.translate(cx, wordY);
    ctx.scale(qPulse, qPulse);
    drawWrappedPill(ctx, 0, 0, "? ? ?", "#ffd43b", "#0f172a", "#ffffff", Math.round(40 * sc), W * 0.45);
    ctx.restore();
  } else {
    const isUz = timeline.lang === "uz";
    const mainWord = (isUz ? pick.uz : pick.en).toUpperCase();
    const fillCol = pick.colorId === "white" ? "#ffffff" : pick.fill;
    const strokeCol = pick.colorId === "white" ? "#1e293b" : pick.stroke;
    const wordScale = easeOutBack(clamp01(localT / 0.28));

    drawOutlinedText(ctx, mainWord, cx, wordY, Math.round(82 * sc), fillCol, strokeCol, wordScale);

    const subText = isUz
      ? `INGLIZCHADA: ${pick.en.toUpperCase()}`
      : pick.enName.toUpperCase();
    const subBg = isUz ? "#0f172a" : pick.fill;
    const subFg = isUz ? "#ffd43b" : (pick.colorId === "yellow" || pick.colorId === "white" ? "#0f172a" : "#ffffff");
    drawWrappedPill(ctx, cx, H * 0.752, subText, subBg, subFg, "#ffffff", Math.round(28 * sc), W * 0.78, "star", t * 1.4);
  }
}
