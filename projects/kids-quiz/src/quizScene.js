/**
 * Deterministic 1080x1920 Kids Quiz Scene Renderer (Node Skia + Browser).
 * Supports "colors", "animals", and "fruits" topics with zero Math.random() calls.
 */
import {
  FONT_FAMILY,
  clamp01,
  drawCelebrationBurst,
  drawMiniStar,
  drawOutlinedText,
  drawOutlinedWordCard,
  drawWrappedPill,
  easeOutBack,
  getLogicalCanvasSize,
  isLightHex,
} from "../../../shared/canvasHelpers.js";
import { drawColorProp } from "./props/colorProps.js";
import { drawAnimalProp } from "./props/animalProps.js";
import { drawFruitProp } from "./props/fruitProps.js";
import { renderNatureScene } from "./natureScenes.js";

export function renderCalmQuizBackdrop(ctx, t, accentHex = null, tintStrength = 0, sceneId = "mountain_river") {
  renderNatureScene(ctx, t, sceneId, accentHex, tintStrength);
}

function getItemIndex(obj) {
  if (!obj) return null;
  if (typeof obj.itemIndex === "number") return obj.itemIndex;
  if (typeof obj.colorIndex === "number") return obj.colorIndex;
  return null;
}

function isRevealedKind(kind) {
  return (
    kind === "reveal_fill" ||
    kind === "reveal_answer" ||
    kind === "reinforce" ||
    kind === "practice_count"
  );
}

function isDarkAccentText(pick) {
  return Boolean(pick?.darkText || pick?.colorId === "yellow" || pick?.colorId === "white" || isLightHex(pick?.fill));
}

function getWordCardStyle(pick) {
  if (pick?.colorId === "black") {
    return {
      fill: "#1e293b",
      stroke: "#020617",
      cardBg: "rgba(248, 250, 252, 0.94)",
      cardBorder: "#0f172a",
    };
  }
  const isWhite = pick?.colorId === "white";
  return {
    fill: isWhite ? "#ffffff" : pick.fill,
    stroke: isWhite ? "#1e293b" : pick.stroke || "#0f172a",
    cardBg: "rgba(15, 23, 42, 0.84)",
    cardBorder: "#ffffff",
  };
}

function computeQuizLayout(W, H, timeline) {
  const safeTop = typeof timeline?._safeTop === "number" ? timeline._safeTop : 0;
  const isWide = W >= H * 1.1;

  if (isWide) {
    const topY = Math.max(H * 0.08, safeTop > 0 ? safeTop + 10 : 66);
    const usableH = Math.max(360, H - topY - 24);
    const sc = Math.max(0.58, Math.min(1.05, Math.min(W / 1380, usableH / 740)));
    const stripY = topY + 26 * sc;
    const bodyTop = stripY + 42 * sc;
    const bodyBot = H - 28 * sc;
    const bodyH = Math.max(260, bodyBot - bodyTop);
    const midY = bodyTop + bodyH * 0.50;
    return { isWide: true, safeTop, sc, stripY, bodyTop, bodyBot, bodyH, midY };
  }

  const sc = Math.max(0.46, Math.min(1.15, Math.min(W / 920, H / 1600)));
  const stripY = safeTop > 0 ? Math.max(H * 0.138, safeTop + 28 * sc) : H * 0.138;
  return { isWide: false, safeTop, sc, stripY, bodyTop: stripY + 48 * sc, bodyBot: H * 0.82, bodyH: H * 0.65, midY: H * 0.455 };
}

function drawTopicProp(ctx, topic, pick, mode, progress, t) {
  if (topic === "animals") {
    drawAnimalProp(ctx, pick.propId || pick.animalId, pick, mode, progress, t);
  } else if (topic === "fruits") {
    drawFruitProp(ctx, pick.propId || pick.fruitId, pick, mode, progress, t);
  } else {
    drawColorProp(ctx, pick.propId, pick, mode, progress, t);
  }
}

function drawChannelBadge(ctx, W, H, layout, label = "TinyMind123") {
  const { sc, safeTop, isWide } = layout;
  ctx.save();
  const fontSize = Math.round(18 * sc);
  ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
  const textW = ctx.measureText(label).width;
  const starR = 8 * sc;
  const padX = 14 * sc;
  const gap = 8 * sc;
  const h = 36 * sc;
  const w = padX * 2 + starR * 2 + gap + textW;
  const x = isWide || safeTop > 0 ? 18 : W / 2 - w / 2;
  const cy = isWide || safeTop > 0 ? H - h / 2 - 14 : H * 0.068;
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

function drawProgressStrip(ctx, W, layout, topic, picks, unlockedCount, activeIdx, t) {
  if (!picks || picks.length === 0) return;
  const { sc, stripY: y } = layout;
  const total = picks.length;
  const hasAvatarCards = topic === "animals" || topic === "fruits";

  // For > 10 items (e.g. 25 or 34 animals), render a compact counter pill + 8-slot sliding window
  let startIdx = 0;
  let endIdx = total;
  let counterW = 0;
  const maxVisible = 8;

  if (total > 10) {
    const focus = activeIdx >= 0 ? activeIdx : Math.max(0, unlockedCount - 1);
    startIdx = Math.max(0, Math.min(total - maxVisible, focus - Math.floor(maxVisible / 2)));
    endIdx = Math.min(total, startIdx + maxVisible);
    counterW = 110 * sc;
  }

  const visible = picks.slice(startIdx, endIdx);
  const visCount = visible.length;
  const dotR = (visCount > 7 ? 20 : visCount > 5 ? 24 : 28) * sc;
  const availW = W - 140 - (counterW ? counterW + 18 * sc : 0);
  const gap = Math.min(availW / visCount, (visCount > 7 ? 64 : 84) * sc);
  const stripCenterX = W / 2 + (counterW ? (counterW + 18 * sc) * 0.5 : 0);

  if (counterW > 0) {
    const labelNum = Math.min(total, Math.max(1, unlockedCount || (activeIdx >= 0 ? activeIdx + 1 : 1)));
    const counterX = stripCenterX - ((visCount - 1) * gap) / 2 - dotR - 18 * sc - counterW / 2;
    drawWrappedPill(
      ctx,
      counterX,
      y,
      `${labelNum}/${total}`,
      "rgba(15, 23, 42, 0.72)",
      "#ffd43b",
      "#ffffff",
      Math.round(22 * sc),
      counterW
    );
  }

  visible.forEach((p, localIdx) => {
    const idx = startIdx + localIdx;
    const x = stripCenterX + (localIdx - (visCount - 1) / 2) * gap;
    const isUnlocked = idx < unlockedCount;
    const isCurrent = idx === activeIdx;

    ctx.save();
    ctx.translate(x, y);
    if (isCurrent && !isUnlocked) {
      const pulse = 1 + Math.sin(t * 6) * 0.08;
      ctx.scale(pulse, pulse);
    }

    if (isUnlocked) {
      if (hasAvatarCards) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = p.fill;
        ctx.lineWidth = 4.2 * sc;
        ctx.beginPath();
        ctx.arc(0, 0, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, dotR - 3 * sc, 0, Math.PI * 2);
        ctx.clip();
        const miniScale = (dotR * 0.72) / 140;
        ctx.scale(miniScale, miniScale);
        drawTopicProp(ctx, topic, p, "revealed", 1, t + idx * 0.4);
        ctx.restore();
      } else {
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

        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(-dotR * 0.28, -dotR * 0.28, dotR * 0.24, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = isCurrent ? "rgba(255, 255, 255, 0.58)" : "rgba(255, 255, 255, 0.28)";
      ctx.strokeStyle = isCurrent ? "#ffd43b" : "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = (isCurrent ? 4 : 2.5) * sc;
      ctx.beginPath();
      ctx.arc(0, 0, dotR * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (hasAvatarCards) {
        ctx.fillStyle = isCurrent ? "#0f172a" : "rgba(15, 23, 42, 0.55)";
        ctx.font = `900 ${Math.round(dotR * 0.95)}px ${FONT_FAMILY}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", 0, 1);
      }
    }
    ctx.restore();
  });
}

function drawCountdownRing(ctx, cx, cy, stageR, sc, progress01, t) {
  const rem = clamp01(1 - progress01);
  const countNum = Math.max(1, Math.min(3, Math.ceil(rem * 3)));
  const startAng = -Math.PI / 2;
  const endAng = startAng + Math.PI * 2 * rem;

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

function drawSoundWaves(ctx, cx, cy, stageR, sc, cueStart, t) {
  const dt = Math.max(0, t - cueStart);
  ctx.save();
  ctx.lineCap = "round";
  for (let side of [-1, 1]) {
    for (let ring = 0; ring < 2; ring++) {
      const p = (dt * 2.2 + ring * 0.45) % 1;
      const r = stageR + (24 + p * 44) * sc;
      const alpha = (1 - p) * 0.85;
      ctx.strokeStyle = `rgba(255, 212, 59, ${alpha.toFixed(3)})`;
      ctx.lineWidth = (7 - p * 3) * sc;
      ctx.beginPath();
      if (side < 0) {
        ctx.arc(cx, cy, r, Math.PI * 0.82, Math.PI * 1.18);
      } else {
        ctx.arc(cx, cy, r, -Math.PI * 0.18, Math.PI * 0.18);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHookStage(ctx, W, H, layout, t, timeline, item) {
  const { isWide, sc, bodyTop, bodyBot } = layout;
  const picks = timeline.picks || [];
  const topic = timeline.topic;
  const hasAvatarCards = topic === "animals" || topic === "fruits";

  const isEn = timeline.lang === "en";
  const defaultMsg =
    topic === "animals"
      ? isEn
        ? "What animals will we find?"
        : "Bugun qaysi hayvonlarni topamiz?"
      : topic === "fruits"
        ? isEn
          ? "What fruits will we find?"
          : "Bugun qaysi mevalarni topamiz?"
        : isEn
          ? "What colors will we find?"
          : "Bugun qaysi ranglarni topamiz?";
  const msg = item.display || defaultMsg;

  const bannerY = isWide ? bodyTop + 36 * sc : H * 0.24;
  drawWrappedPill(ctx, isWide ? W * 0.5 : W * 0.49, bannerY, msg, "#0f172a", "#ffffff", "#ffd43b", Math.round(34 * sc), isWide ? W * 0.72 : W * 0.82);

  const cx = isWide ? W * 0.5 : W * 0.49;
  const centerY = isWide ? bodyTop + 86 * sc + (bodyBot - (bodyTop + 86 * sc)) * 0.50 : H * 0.46;

  const orbitItems = picks.slice(0, Math.min(10, picks.length));
  const orbitR = isWide ? Math.min(190 * sc, (bodyBot - centerY - 46 * sc) * 0.92) : 200 * sc;
  const centerCircleR = isWide ? Math.min(120 * sc, orbitR * 0.62) : 128 * sc;
  for (let i = 0; i < orbitItems.length; i++) {
    const a = (i / Math.max(1, orbitItems.length)) * Math.PI * 2 + t * 1.1;
    const dx = cx + Math.cos(a) * orbitR;
    const dy = centerY + Math.sin(a) * (orbitR * (isWide ? 0.82 : 0.78));
    ctx.save();
    if (hasAvatarCards) {
      const badgeR = (isWide ? 36 : 42) * sc;
      ctx.translate(dx, dy);
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = orbitItems[i].fill;
      ctx.lineWidth = 4.5 * sc;
      ctx.beginPath();
      ctx.arc(0, 0, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const miniScale = (badgeR * 0.68) / 140;
      ctx.scale(miniScale, miniScale);
      drawTopicProp(ctx, topic, orbitItems[i], "silhouette", 1, t + i * 0.4);
    } else {
      ctx.fillStyle = orbitItems[i].fill;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5 * sc;
      ctx.beginPath();
      ctx.arc(dx, dy, (isWide ? 30 : 36) * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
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
  ctx.arc(0, 0, centerCircleR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawOutlinedText(ctx, "?", 0, 6 * sc, centerCircleR * 1.15, "#ff922b", "#7c2d12");
  ctx.restore();
}

function getCountSlotLayout(n, cardW, cardH, sc) {
  if (n <= 1) {
    return { slots: [{ x: 0, y: -8 * sc }], propScale: 1.05 * sc };
  }
  if (n === 2) {
    return {
      slots: [{ x: -165 * sc, y: -8 * sc }, { x: 165 * sc, y: -8 * sc }],
      propScale: 0.82 * sc,
    };
  }
  if (n === 3) {
    return {
      slots: [{ x: -230 * sc, y: -8 * sc }, { x: 0, y: -8 * sc }, { x: 230 * sc, y: -8 * sc }],
      propScale: 0.68 * sc,
    };
  }
  if (n === 4) {
    return {
      slots: [
        { x: -160 * sc, y: -96 * sc },
        { x: 160 * sc, y: -96 * sc },
        { x: -160 * sc, y: 96 * sc },
        { x: 160 * sc, y: 96 * sc },
      ],
      propScale: 0.64 * sc,
    };
  }
  if (n === 5) {
    return {
      slots: [
        { x: -220 * sc, y: -96 * sc },
        { x: 0, y: -96 * sc },
        { x: 220 * sc, y: -96 * sc },
        { x: -125 * sc, y: 96 * sc },
        { x: 125 * sc, y: 96 * sc },
      ],
      propScale: 0.58 * sc,
    };
  }
  if (n === 6) {
    return {
      slots: [
        { x: -220 * sc, y: -96 * sc },
        { x: 0, y: -96 * sc },
        { x: 220 * sc, y: -96 * sc },
        { x: -220 * sc, y: 96 * sc },
        { x: 0, y: 96 * sc },
        { x: 220 * sc, y: 96 * sc },
      ],
      propScale: 0.57 * sc,
    };
  }
  const cols = Math.ceil(Math.sqrt(n * 1.45));
  const rows = Math.ceil(n / cols);
  const cellW = (cardW * 0.82) / cols;
  const cellH = (cardH * 0.78) / rows;
  const slots = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const rowOffset = (cols - inRow) * cellW * 0.5;
    slots.push({
      x: -((cols - 1) * cellW) / 2 + rowOffset + col * cellW,
      y: -((rows - 1) * cellH) / 2 + row * cellH,
    });
  }
  const propScale = Math.min(cellW, cellH) / 270;
  return { slots, propScale };
}

function drawPracticeCountStage(ctx, W, H, layout, t, timeline, active, pick) {
  const { isWide, sc, midY, bodyH } = layout;
  const cardCx = isWide ? W * 0.34 : W * 0.49;
  const centerY = isWide ? midY : H * 0.455;
  const textCx = isWide ? W * 0.77 : cardCx;
  const textMaxW = isWide ? W * 0.36 : W * 0.82;
  const localT = Math.max(0, t - active.start);
  const cues = active.cues || [];
  const targetCount = active.countTarget || pick.count || Math.max(1, cues.length);
  const inSummary = typeof active.summaryStart === "number" && t >= active.summaryStart;
  const isUz = timeline.lang === "uz";

  // Top banner transitions to pick fill color during final summary count
  const bannerBg = inSummary ? pick.fill : "#0f172a";
  const bannerFg = inSummary ? (isDarkAccentText(pick) ? "#0f172a" : "#ffffff") : "#ffffff";
  const bannerBorder = inSummary ? "#ffffff" : "#ffd43b";
  const bannerText = inSummary
    ? active.summaryDisplay || `${targetCount} ${(isUz ? pick.uz : pick.pluralEn || pick.en).toUpperCase()}!`
    : active.display || (isUz ? "KELING, SANAYMIZ!" : "LET'S COUNT!");
  drawWrappedPill(
    ctx,
    textCx,
    isWide ? midY - 115 * sc : H * 0.23,
    bannerText,
    bannerBg,
    bannerFg,
    bannerBorder,
    Math.round(30 * sc),
    textMaxW
  );

  // Clean wide showcase stage card so 1..N fruits pop in side-by-side without clipping
  const cardW = isWide ? Math.min(W * 0.50, 680 * sc) : Math.min(W * 0.86, 860 * sc);
  const cardH = isWide ? Math.min(410 * sc, bodyH * 0.80) : 445 * sc;
  const cardR = 48 * sc;
  const enterPop = easeOutBack(clamp01(localT / 0.28));

  ctx.save();
  ctx.translate(cardCx, centerY);
  ctx.scale(enterPop, enterPop);

  ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2 + 14 * sc, cardW, cardH, cardR);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = pick.fill;
  ctx.lineWidth = 9 * sc;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, cardR);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = pick.bgTint || "rgba(226, 232, 240, 0.7)";
  ctx.lineWidth = 4 * sc;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 + 12 * sc, -cardH / 2 + 12 * sc, cardW - 24 * sc, cardH - 24 * sc, Math.max(18, cardR - 10 * sc));
  ctx.stroke();

  const { slots, propScale } = getCountSlotLayout(targetCount, cardW, cardH, sc);
  let visibleCount = 0;
  let latestCue = null;

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const cue = cues[i];
    const cueStart = cue ? cue.start : active.start + 0.55 + i * 0.65;
    const cueEnd = cue ? cue.end : cueStart + 0.55;
    const isRevealedSlot = t >= cueStart;
    const isActiveCue = t >= cueStart && t <= cueEnd;

    if (!isRevealedSlot) {
      ctx.save();
      ctx.translate(slot.x, slot.y);
      const slotR = Math.min(72 * sc, 118 * propScale);
      ctx.setLineDash([10 * sc, 8 * sc]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
      ctx.lineWidth = 3.5 * sc;
      ctx.beginPath();
      ctx.arc(0, 0, slotR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      ctx.font = `900 ${Math.round(slotR * 0.72)}px ${FONT_FAMILY}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), 0, 2 * sc);
      ctx.restore();
      continue;
    }

    visibleCount = i + 1;
    latestCue = { start: cueStart, end: cueEnd, num: i + 1 };

    const dt = Math.max(0, t - cueStart);
    const popScale = easeOutBack(clamp01(dt / 0.24));
    const emphasis = isActiveCue
      ? 1.09 + Math.sin(dt * 12) * 0.035
      : inSummary
        ? 1.0 + Math.sin(t * 6 + i * 0.7) * 0.04
        : 1.0;

    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.scale(popScale * emphasis, popScale * emphasis);

    if (isActiveCue) {
      ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
      ctx.strokeStyle = "#ffd43b";
      ctx.lineWidth = 4.5 * sc;
      ctx.beginPath();
      ctx.arc(0, 0, 148 * propScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.scale(propScale, propScale);
    drawFruitProp(ctx, pick.propId || pick.fruitId, pick, "revealed", 1, t + i * 0.35);
    ctx.restore();

    // Pop sparkle stars during initial 0.42s entrance
    if (dt < 0.42) {
      const sp = dt / 0.42;
      const dist = (60 + sp * 58) * sc;
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.45;
        drawMiniStar(ctx, Math.cos(ang) * dist, Math.sin(ang) * dist, (1 - sp) * 14 * sc, (1 - sp) * 6 * sc, ang, "#ffd43b", "#0f172a");
      }
    }

    // Crisp corner number badge beneath/right of each counted fruit
    const bx = 92 * propScale;
    const by = 88 * propScale;
    const br = Math.max(19 * sc, 24 * sc);
    ctx.fillStyle = isActiveCue || inSummary ? "#ffd43b" : pick.fill;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3.2 * sc;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isActiveCue || inSummary || isDarkAccentText(pick) ? "#0f172a" : "#ffffff";
    ctx.font = `900 ${Math.round(br * 1.15)}px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), bx, by + 1 * sc);
    ctx.restore();
  }
  ctx.restore();

  if (inSummary) {
    drawCelebrationBurst(ctx, cardCx, centerY, sc, Math.max(0, t - active.summaryStart), pick.fill);
  }

  // Bottom / right synchronized counter readout
  const wordY = isWide ? midY + 8 * sc : H * 0.675;
  const subY = isWide ? midY + 122 * sc : H * 0.752;
  const wordStyle = getWordCardStyle(pick);

  if (inSummary) {
    const sumPop = easeOutBack(clamp01((t - active.summaryStart) / 0.28));
    const sumLabel = active.summaryDisplay || `${targetCount} ${(isUz ? pick.uz : pick.pluralEn || pick.en).toUpperCase()}!`;
    let sumSize = Math.round((isWide ? 62 : 76) * sc);
    ctx.save();
    ctx.font = `900 ${sumSize}px ${FONT_FAMILY}`;
    const mw = ctx.measureText(sumLabel).width;
    const fitW = textMaxW * 0.88;
    if (mw > fitW) {
      sumSize = Math.max(Math.round(36 * sc), Math.floor(sumSize * (fitW / mw)));
    }
    ctx.restore();
    drawOutlinedWordCard(ctx, sumLabel, textCx, wordY, sumSize, wordStyle.fill, wordStyle.stroke, wordStyle.cardBg, wordStyle.cardBorder, sumPop);

    const subTxt = isUz
      ? `INGLIZCHADA: ${targetCount} ${(targetCount === 1 ? pick.en : pick.pluralEn || pick.en).toUpperCase()}`
      : (pick.enFact || pick.en).toUpperCase();
    const subBg = isUz ? "#0f172a" : pick.fill;
    const subFg = isUz ? "#ffd43b" : isDarkAccentText(pick) ? "#0f172a" : "#ffffff";
    drawWrappedPill(ctx, textCx, subY, subTxt, subBg, subFg, "#ffffff", Math.round(28 * sc), textMaxW, "star", t * 1.4);
  } else if (visibleCount > 0 && latestCue) {
    const numPop = easeOutBack(clamp01((t - latestCue.start) / 0.22));
    drawOutlinedWordCard(ctx, String(visibleCount), textCx, wordY, Math.round((isWide ? 86 : 104) * sc), "#ffd43b", "#7c2d12", "rgba(15, 23, 42, 0.84)", "#ffffff", numPop);
    const labelName = (isUz ? pick.uz : pick.en).toUpperCase();
    drawWrappedPill(ctx, textCx, subY, `${visibleCount} • ${labelName}`, "#0f172a", "#ffd43b", "#ffffff", Math.round(28 * sc), textMaxW * 0.94);
  } else {
    const seqDots = Array.from({ length: targetCount }, (_, i) => String(i + 1)).join(" • ");
    drawWrappedPill(ctx, textCx, wordY, seqDots, "#ffd43b", "#0f172a", "#ffffff", Math.round(34 * sc), textMaxW * 0.86);
  }
}

function drawFinaleStage(ctx, W, H, layout, t, timeline, item) {
  const { isWide, sc, bodyTop, bodyBot } = layout;
  const picks = timeline.picks || [];
  const topic = timeline.topic;
  const total = picks.length;
  const cues = item.cues || [];
  const activeCue = cues.find((c) => t >= c.start && t <= c.end);
  const activeCueIdx = getItemIndex(activeCue);

  // Paginate cleanly into 8-card pages when > 12 items (e.g. 25 or 34 animals)
  const pageSize = isWide ? 10 : 8;
  let visiblePicks = picks;
  let pageOffset = 0;
  if (total > 12) {
    const pageIdx = activeCueIdx !== null ? Math.floor(activeCueIdx / pageSize) : 0;
    pageOffset = pageIdx * pageSize;
    visiblePicks = picks.slice(pageOffset, pageOffset + pageSize);
  }

  const n = visiblePicks.length;
  const cols = isWide ? (n <= 3 ? n : n <= 8 ? 4 : 5) : n <= 4 ? 2 : n <= 6 ? 3 : 4;
  const rows = Math.ceil(n / Math.max(1, cols));
  const gridTop = isWide ? bodyTop + 14 * sc : H * 0.255;
  const gridBot = isWide ? bodyBot - 88 * sc : H * 0.675;
  const gridW = isWide ? W * 0.88 : W * 0.84;
  const gridLeft = (W - gridW) / 2;
  const cellW = gridW / Math.max(1, cols);
  const cellH = (gridBot - gridTop) / Math.max(1, rows);
  const cardR = isWide
    ? Math.min(cellW * 0.30, cellH * 0.29, 86 * sc)
    : Math.min(cellW * 0.39, cellH * (rows >= 3 ? 0.30 : 0.38));

  visiblePicks.forEach((p, localIdx) => {
    const idx = pageOffset + localIdx;
    const col = localIdx % cols;
    const row = Math.floor(localIdx / cols);
    const itemsInRow = row === rows - 1 ? n - row * cols : cols;
    const rowOffset = (cols - itemsInRow) * cellW * 0.5;
    const cx = gridLeft + rowOffset + (col + 0.5) * cellW;
    const cy = gridTop + (row + (isWide ? 0.40 : 0.46)) * cellH;

    const isSpoken = activeCueIdx !== null ? activeCueIdx === idx : false;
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
    ctx.translate(0, -cardR * 0.04);
    const propScale = (cardR * 0.68) / 140;
    ctx.scale(propScale, propScale);
    drawTopicProp(ctx, timeline.topic, p, "revealed", 1, t + idx * 0.4);
    ctx.restore();

    const lbl = timeline.lang === "en" ? p.en.toUpperCase() : p.uz.toUpperCase();
    const fg = isDarkAccentText(p) ? "#0f172a" : "#ffffff";
    drawWrappedPill(ctx, 0, cardR + (isWide ? 24 : 18) * sc, lbl, p.fill, fg, "#0f172a", Math.round((isWide ? 18 : 21) * sc), cellW * 0.92);
    ctx.restore();
  });

  const bottomPillY = isWide ? bodyBot - 36 * sc : H * 0.76;
  const bottomPillX = isWide ? W * 0.5 : W * 0.49;
  const bottomMaxW = isWide ? W * 0.65 : W * 0.80;

  if (item.kind === "outro") {
    const msg = timeline.lang === "en" ? "GREAT JOB!" : "BARAKALLA!";
    drawCelebrationBurst(ctx, bottomPillX, isWide ? layout.midY : H * 0.48, sc, t - item.start, "#ffd43b");
    drawWrappedPill(ctx, bottomPillX, bottomPillY, msg, "#22c55e", "#ffffff", "#ffffff", Math.round(40 * sc), bottomMaxW, "party");
  } else {
    const isEn = timeline.lang === "en";
    const defaultRecap =
      topic === "animals"
        ? isEn
          ? "LOOK AT ALL THE ANIMALS!"
          : "HAYVONLARNI TAKRORLAYMIZ!"
        : topic === "fruits"
          ? isEn
            ? "LOOK AT ALL THE FRUITS!"
            : "MEVALARNI TAKRORLAYMIZ!"
          : isEn
            ? "LOOK AT ALL THE COLORS!"
            : "RANGLARNI TAKRORLAYMIZ!";
    const recapMsg = item.display || defaultRecap;
    drawWrappedPill(ctx, bottomPillX, bottomPillY, recapMsg, "#0f172a", "#ffd43b", "#ffffff", Math.round(30 * sc), bottomMaxW, "star", t * 1.5);
  }
}

/**
 * Main deterministic frame renderer for Kids Quiz videos (colors, animals & fruits).
 */
export function renderQuizFrame(ctx, t, timeline) {
  const { W, H } = getLogicalCanvasSize(ctx);
  const layout = computeQuizLayout(W, H, timeline);
  const { isWide, sc, bodyH, midY } = layout;

  const topic = ["animals", "fruits"].includes(timeline?.topic) ? timeline.topic : "colors";
  const items = timeline?.items || [];
  const picks = timeline?.picks || [];
  let active = items.find((it) => t >= it.start && t <= it.end);
  if (!active && items.length > 0) {
    active = [...items].reverse().find((it) => t >= it.start) || items[0];
  }

  let unlockedCount = 0;
  let activeItemIdx = -1;
  let tintColor = null;
  let tintStrength = 0;

  if (active) {
    const idx = getItemIndex(active);
    if (active.kind === "finale" || active.kind === "outro") {
      unlockedCount = picks.length;
    } else if (idx !== null) {
      activeItemIdx = idx;
      const revealedNow = isRevealedKind(active.kind);
      unlockedCount = idx + (revealedNow ? 1 : 0);
      if (revealedNow) {
        const pick = picks[idx];
        tintColor = pick?.fill || null;
        const isRevealStart = active.kind === "reveal_fill" || active.kind === "reveal_answer";
        tintStrength = isRevealStart ? clamp01((t - active.start) / 0.6) : 1;
      }
    }
  }

  const sceneId = timeline?.sceneId || "mountain_river";
  renderCalmQuizBackdrop(ctx, t, tintColor, tintStrength, sceneId);
  drawChannelBadge(ctx, W, H, layout);
  drawProgressStrip(ctx, W, layout, topic, picks, unlockedCount, activeItemIdx, t);

  if (!active) return;

  if (active.kind === "hook") {
    drawHookStage(ctx, W, H, layout, t, timeline, active);
    return;
  }

  if (active.kind === "finale" || active.kind === "outro") {
    drawFinaleStage(ctx, W, H, layout, t, timeline, active);
    return;
  }

  const pickIdx = getItemIndex(active) ?? 0;
  const pick = picks[pickIdx] || picks[0];
  if (!pick) return;

  if (active.kind === "practice_count") {
    drawPracticeCountStage(ctx, W, H, layout, t, timeline, active, pick);
    return;
  }

  const cx = isWide ? W * 0.30 : W * 0.49;
  const centerY = isWide ? midY : H * 0.455;
  const stageR = isWide ? Math.min(205 * sc, bodyH * 0.38) : 212 * sc;
  const textCx = isWide ? W * 0.685 : cx;
  const textMaxW = isWide ? W * 0.45 : W * 0.82;
  const localT = Math.max(0, t - active.start);
  const isRevealed = isRevealedKind(active.kind);

  // Top / Right-top question / clue / reveal banner
  let bannerText = active.display || "";
  let bannerBg = "#0f172a";
  let bannerFg = "#ffffff";
  let bannerBorder = "#ffd43b";
  if (active.kind === "question_wait") {
    bannerBg = "#1e3a8a";
    bannerBorder = "#ffffff";
  } else if (isRevealed) {
    bannerBg = pick.fill;
    bannerFg = isDarkAccentText(pick) ? "#0f172a" : "#ffffff";
    bannerBorder = "#ffffff";
  }
  drawWrappedPill(
    ctx,
    textCx,
    isWide ? midY - 120 * sc : H * 0.23,
    bannerText,
    bannerBg,
    bannerFg,
    bannerBorder,
    Math.round(30 * sc),
    textMaxW
  );

  let stageScale = 1;
  if (active.kind === "intro_clue") {
    stageScale = easeOutBack(clamp01(localT / 0.35));
  } else if (active.kind === "question_wait") {
    stageScale = 1 + Math.sin(t * 4.5) * 0.025;
  } else if (active.kind === "reveal_fill" || active.kind === "reveal_answer") {
    const popT = clamp01(localT / 0.45);
    stageScale = 1 + Math.sin(popT * Math.PI) * 0.12 + Math.sin(t * 6) * 0.02;
  } else {
    stageScale = 1 + Math.sin(t * 5) * 0.035;
  }

  // Stage spotlight card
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

  const propScale = (stageR / 212) * 1.20;
  ctx.scale(propScale, propScale);
  if (topic === "animals" || topic === "fruits") {
    const mode = isRevealed ? "revealed" : "silhouette";
    const revProg = active.kind === "reveal_answer" ? clamp01(localT / 0.32) : 1;
    drawTopicProp(ctx, topic, pick, mode, revProg, t);
  } else {
    drawColorProp(ctx, pick.propId, pick, "revealed", 1, t);
  }
  ctx.restore();

  // Audio wave pulses synchronized with animal SFX cues during guessing
  if (topic === "animals" && !isRevealed && Array.isArray(active.sfxCues)) {
    const activeSfx = active.sfxCues.find((c) => t >= c.start && t <= c.end);
    if (activeSfx) {
      drawSoundWaves(ctx, cx, centerY, stageR, sc, activeSfx.start, t);
    }
  }

  if (active.kind === "question_wait") {
    const qProg = clamp01((t - active.start) / Math.max(0.4, active.end - active.start));
    drawCountdownRing(ctx, cx, centerY, stageR, sc, qProg, t);
  }

  if (active.kind === "reveal_fill" || active.kind === "reveal_answer") {
    drawCelebrationBurst(ctx, cx, centerY, sc, localT, pick.fill);
  }

  // Bottom / Right Word Card
  const wordY = isWide ? midY + 8 * sc : H * 0.675;
  const subY = isWide ? midY + 124 * sc : H * 0.752;
  if (!isRevealed) {
    const qPulse = 1 + Math.sin(t * 7) * 0.05;
    ctx.save();
    ctx.translate(textCx, wordY);
    ctx.scale(qPulse, qPulse);
    drawWrappedPill(ctx, 0, 0, "? ? ?", "#ffd43b", "#0f172a", "#ffffff", Math.round(40 * sc), isWide ? textMaxW * 0.6 : W * 0.45);
    ctx.restore();
  } else {
    const isUz = timeline.lang === "uz";
    const mainWord = (isUz ? pick.uz : pick.en).toUpperCase();
    const wordStyle = getWordCardStyle(pick);
    const wordScale = easeOutBack(clamp01(localT / 0.28));

    // Fit long color/animal names cleanly inside viewport/column width
    let wordSize = Math.round((isWide ? 66 : 80) * sc);
    ctx.save();
    ctx.font = `900 ${wordSize}px ${FONT_FAMILY}`;
    const measured = ctx.measureText(mainWord).width;
    const fitMax = isWide ? textMaxW * 0.86 : W * 0.80;
    if (measured > fitMax) {
      wordSize = Math.max(Math.round(36 * sc), Math.floor(wordSize * (fitMax / measured)));
    }
    ctx.restore();

    drawOutlinedWordCard(ctx, mainWord, textCx, wordY, wordSize, wordStyle.fill, wordStyle.stroke, wordStyle.cardBg, wordStyle.cardBorder, wordScale);

    const subText = isUz
      ? `INGLIZCHADA: ${pick.en.toUpperCase()}`
      : topic === "animals"
        ? (pick.soundEn || pick.en).toUpperCase()
        : topic === "fruits"
          ? (pick.enFact || pick.en).toUpperCase()
          : pick.enName.toUpperCase();
    const subBg = isUz ? "#0f172a" : pick.fill;
    const subFg = isUz ? "#ffd43b" : isDarkAccentText(pick) ? "#0f172a" : "#ffffff";
    drawWrappedPill(ctx, textCx, subY, subText, subBg, subFg, "#ffffff", Math.round(28 * sc), textMaxW, "star", t * 1.4);
  }
}
