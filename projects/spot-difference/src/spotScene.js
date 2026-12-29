/**
 * Pure Deterministic Canvas 2D Renderer for Spot-the-Difference (16:9 TV/Desktop & 9:16 Mobile/Shorts).
 * Zero Node-only imports and zero Math.random().
 */
import { getLogicalCanvasSize } from "../../../shared/canvasHelpers.js";

function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function easeOutBack(x) {
  const c = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeOutCubic(x) {
  const c = clamp01(x);
  return 1 - Math.pow(1 - c, 3);
}

function drawRoundedImageCard(ctx, img, x, y, w, h, radius, badgeText, badgeBg, popScale = 1, badgeFontSize = 24) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  ctx.scale(popScale, popScale);
  ctx.translate(-cx, -cy);

  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  if (img) {
    const iw = img.width || img.naturalWidth || w;
    const ih = img.height || img.naturalHeight || h;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();

  const bScale = badgeFontSize / 24;
  ctx.font = `800 ${badgeFontSize}px "Inter", "DejaVu Sans", sans-serif`;
  const tw = ctx.measureText(badgeText).width;
  const pw = tw + 30 * bScale;
  const ph = 42 * bScale;
  const px = x + 18 * bScale;
  const py = y + 16 * bScale;

  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, ph / 2);
  ctx.fill();

  ctx.strokeStyle = badgeBg;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, ph / 2);
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, px + 15 * bScale, py + ph / 2 + 1);

  ctx.restore();
}

function drawSpotBackdrop(ctx, W, H) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#080d1b");
  bg.addColorStop(0.5, "#111a33");
  bg.addColorStop(1, "#070b17");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, H * 0.48, 40, W / 2, H * 0.48, Math.max(W, H) * 0.55);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.14)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
}

export function renderSpotFrame(ctx, t, timeline) {
  const { W: rawW, H: rawH } = getLogicalCanvasSize(ctx);
  const isWide = rawW >= rawH * 1.1;
  const duration = timeline.duration || 15.0;
  const isUz = (timeline.lang || "uz") === "uz";
  const diffCount = Number.isFinite(Number(timeline.diffCount)) && Number(timeline.diffCount) > 0 ? Number(timeline.diffCount) : null;

  drawSpotBackdrop(ctx, rawW, rawH);

  const topPill = diffCount
    ? isUz
      ? `${diffCount} TA FARQNI TOP!`
      : `SPOT ${diffCount} DIFFERENCES!`
    : isUz
      ? "FARQLARNI TOP!"
      : "SPOT THE DIFFERENCES!";
  const line1 = diffCount
    ? isUz
      ? `15 soniyada ${diffCount} ta farqni`
      : `Can you spot ${diffCount} differences`
    : isUz
      ? "15 soniyada barcha farqlarni"
      : "Can you spot all differences";
  const line2 = isUz ? "topa olasizmi? 👀" : "in just 15 seconds? 👀";

  const remain = Math.max(0, duration - t);
  const progress = clamp01(remain / duration);
  const urgent = remain <= 3.2;
  const popA = t < 0.42 ? 0.92 + 0.08 * easeOutBack(t / 0.42) : 1;
  const popB = t < 0.48 ? 0.92 + 0.08 * easeOutBack(Math.max(0, t - 0.06) / 0.42) : 1;
  const isEnd = t >= 12.8;
  const ctaAlpha = isEnd ? easeOutCubic((t - 12.8) / 0.35) : 0.85;
  const ctaText = isEnd
    ? isUz
      ? "Nechtasini topdingiz? Izohga yozing!"
      : "How many did you find? Comment!"
    : isUz
      ? "Javoblar yashirin — diqqat bilan qarang! 👀"
      : "Answers hidden — look closely! 👀";

  if (isWide) {
    const W = rawW;
    const H = rawH;
    const safeTop = typeof timeline._safeTop === "number" && timeline._safeTop > 0 ? timeline._safeTop : 0;
    const sc = Math.max(0.56, Math.min(1.08, Math.min(W / 1600, Math.max(380, H - safeTop) / 860)));
    const sidePad = Math.max(48, Math.round(W * 0.036));
    const headAlpha = clamp01(t / 0.35);

    ctx.save();
    ctx.globalAlpha = headAlpha;
    const headY = safeTop > 0 ? safeTop + 26 * sc : H * 0.075;
    ctx.font = `900 ${Math.round(20 * sc)}px "Inter", "DejaVu Sans", sans-serif`;
    const pillW = ctx.measureText(topPill).width + 36 * sc;
    const pillH = 34 * sc;
    ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
    ctx.beginPath();
    ctx.roundRect((W - pillW) / 2, headY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(topPill, W / 2, headY + 1);

    ctx.font = `900 ${Math.round(36 * sc)}px "Inter", "DejaVu Sans", sans-serif`;
    const fullPrompt = `${line1} ${line2}`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(fullPrompt, W / 2, headY + 46 * sc);
    ctx.restore();

    const cardsTop = headY + 76 * sc;
    const footerH = 112 * sc;
    const availH = Math.max(180, H - cardsTop - footerH - 18 * sc);
    const gap = Math.round(28 * sc);
    const maxCardW = (W - sidePad * 2 - gap) / 2;
    const cardH = Math.min(availH, maxCardW * (636 / 990));
    const cardW = cardH * (990 / 636);
    const leftX = W / 2 - gap / 2 - cardW;
    const rightX = W / 2 + gap / 2;
    const cardY = cardsTop + (availH - cardH) * 0.5;
    const badgeFontSize = Math.round(20 * sc);

    drawRoundedImageCard(
      ctx,
      timeline._imgA,
      leftX,
      cardY,
      cardW,
      cardH,
      22 * sc,
      isUz ? "1 • ASOSIY RASM" : "1 • ORIGINAL",
      "#38bdf8",
      popA,
      badgeFontSize
    );
    drawRoundedImageCard(
      ctx,
      timeline._imgB,
      rightX,
      cardY,
      cardW,
      cardH,
      22 * sc,
      diffCount ? (isUz ? `2 • ${diffCount} TA FARQNI TOPING` : `2 • SPOT ${diffCount} DIFFS`) : isUz ? "2 • FARQLARNI TOPING" : "2 • SPOT DIFFS",
      "#fbbf24",
      popB,
      badgeFontSize
    );

    const timerY = cardY + cardH + 34 * sc;
    const barW = Math.min(W * 0.56, 860 * sc);
    const barX = (W - barW) / 2;
    const barH = 16 * sc;
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.beginPath();
    ctx.roundRect(barX, timerY - barH / 2, barW, barH, barH / 2);
    ctx.fill();

    const fillW = Math.max(barH, barW * progress);
    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    if (urgent) {
      barGrad.addColorStop(0, "#f43f5e");
      barGrad.addColorStop(1, "#fb923c");
    } else {
      barGrad.addColorStop(0, "#22c55e");
      barGrad.addColorStop(0.6, "#38bdf8");
      barGrad.addColorStop(1, "#fbbf24");
    }
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(barX, timerY - barH / 2, fillW, barH, barH / 2);
    ctx.fill();

    const pulse = urgent ? 1 + 0.07 * Math.abs(Math.sin(t * Math.PI * 3)) : 1;
    ctx.save();
    ctx.translate(W / 2, timerY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = urgent ? "#be123c" : "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, 28 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = urgent ? "#fda4af" : "#38bdf8";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    const secLeft = Math.max(0, Math.ceil(remain - 0.05));
    ctx.font = `900 ${Math.round(25 * sc)}px "Inter", "DejaVu Sans", sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(secLeft), 0, 2);
    ctx.restore();

    const ctaY = Math.min(H - 28 * sc, timerY + 48 * sc);
    ctx.save();
    ctx.globalAlpha = ctaAlpha;
    ctx.font = `${isEnd ? `900 ${Math.round(26 * sc)}px` : `700 ${Math.round(22 * sc)}px`} "Inter", "DejaVu Sans", sans-serif`;
    const ctw = ctx.measureText(ctaText).width + 44 * sc;
    const cth = 44 * sc;
    ctx.fillStyle = isEnd ? "#fbbf24" : "rgba(30, 41, 59, 0.88)";
    ctx.beginPath();
    ctx.roundRect((W - ctw) / 2, ctaY - cth / 2, ctw, cth, cth / 2);
    ctx.fill();
    if (!isEnd) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = isEnd ? "#0f172a" : "#e2e8f0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ctaText, W / 2, ctaY + 1);
    ctx.restore();
    return;
  }

  // Portrait / 9:16 Export exact layout (1080x1920 uniformly scaled)
  const W = 1080;
  const H = 1920;
  const fitScale = Math.min(rawW / W, rawH / H);
  ctx.save();
  ctx.translate((rawW - W * fitScale) / 2, (rawH - H * fitScale) / 2);
  ctx.scale(fitScale, fitScale);

  const headAlpha = clamp01(t / 0.35);
  ctx.save();
  ctx.globalAlpha = headAlpha;
  ctx.font = '900 24px "Inter", "DejaVu Sans", sans-serif';
  const pillW = ctx.measureText(topPill).width + 44;
  ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
  ctx.beginPath();
  ctx.roundRect((W - pillW) / 2, 48, pillW, 40, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(topPill, W / 2, 69);

  ctx.font = '900 48px "Inter", "DejaVu Sans", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.fillText(line1, W / 2, 130);
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(line2, W / 2, 184);
  ctx.restore();

  const cardW = 990;
  const cardH = 636;
  const cardX = Math.round((W - cardW) / 2);
  const topY = 224;
  const botY = 972;

  drawRoundedImageCard(ctx, timeline._imgA, cardX, topY, cardW, cardH, 26, isUz ? "1 • ASOSIY RASM" : "1 • ORIGINAL", "#38bdf8", popA);

  const timerY = 916;
  const barW = 830;
  const barX = (W - barW) / 2;
  const barH = 18;
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.beginPath();
  ctx.roundRect(barX, timerY - barH / 2, barW, barH, 9);
  ctx.fill();

  const fillW = Math.max(barH, barW * progress);
  const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  if (urgent) {
    barGrad.addColorStop(0, "#f43f5e");
    barGrad.addColorStop(1, "#fb923c");
  } else {
    barGrad.addColorStop(0, "#22c55e");
    barGrad.addColorStop(0.6, "#38bdf8");
    barGrad.addColorStop(1, "#fbbf24");
  }
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(barX, timerY - barH / 2, fillW, barH, 9);
  ctx.fill();

  const pulse = urgent ? 1 + 0.07 * Math.abs(Math.sin(t * Math.PI * 3)) : 1;
  ctx.save();
  ctx.translate(W / 2, timerY);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = urgent ? "#be123c" : "#0f172a";
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = urgent ? "#fda4af" : "#38bdf8";
  ctx.lineWidth = 4;
  ctx.stroke();

  const secLeft = Math.max(0, Math.ceil(remain - 0.05));
  ctx.font = '900 30px "Inter", "DejaVu Sans", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(secLeft), 0, 2);
  ctx.restore();

  drawRoundedImageCard(
    ctx,
    timeline._imgB,
    cardX,
    botY,
    cardW,
    cardH,
    26,
    diffCount ? (isUz ? `2 • ${diffCount} TA FARQNI TOPING` : `2 • SPOT ${diffCount} DIFFS`) : isUz ? "2 • FARQLARNI TOPING" : "2 • SPOT DIFFS",
    "#fbbf24",
    popB
  );

  const ctaY = 1656;
  ctx.save();
  ctx.globalAlpha = ctaAlpha;
  ctx.font = `${isEnd ? "900 34px" : "700 28px"} "Inter", "DejaVu Sans", sans-serif`;
  const ctw = ctx.measureText(ctaText).width + 54;
  const cth = 58;
  ctx.fillStyle = isEnd ? "#fbbf24" : "rgba(30, 41, 59, 0.88)";
  ctx.beginPath();
  ctx.roundRect((W - ctw) / 2, ctaY - cth / 2, ctw, cth, 29);
  ctx.fill();
  if (!isEnd) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = isEnd ? "#0f172a" : "#e2e8f0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ctaText, W / 2, ctaY + 1);
  ctx.restore();

  ctx.restore();
}
