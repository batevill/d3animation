/**
 * Deterministic 2D Canvas Renderer for Kids Multiple-Choice Math Quiz (Node Skia + Browser).
 * Supports both Vertical (9:16, 1080x1920) and Horizontal (16:9, 1920x1080) layouts
 * with zero Math.random() calls and zero heavy shadowBlur filters.
 */
import {
  FONT_FAMILY,
  clamp01,
  drawCelebrationBurst,
  drawMiniStar,
  drawOutlinedText,
  drawPartyCone,
  drawWrappedPill,
  easeOutBack,
} from "../../../shared/canvasHelpers.js";

const PALETTES = [
  {
    id: "sky_play",
    skyTop: "#60a5fa",
    skyBot: "#dbeafe",
    hillBack: "#86efac",
    hillFront: "#4ade80",
    accent: "#2563eb",
  },
  {
    id: "sunny_meadow",
    skyTop: "#fb923c",
    skyBot: "#fef3c7",
    hillBack: "#a7f3d0",
    hillFront: "#34d399",
    accent: "#ea580c",
  },
  {
    id: "lavender_magic",
    skyTop: "#818cf8",
    skyBot: "#ede9fe",
    hillBack: "#93c5fd",
    hillFront: "#60a5fa",
    accent: "#7c3aed",
  },
  {
    id: "mint_ocean",
    skyTop: "#2dd4bf",
    skyBot: "#ecfeff",
    hillBack: "#bae6fd",
    hillFront: "#38bdf8",
    accent: "#0d9488",
  },
  {
    id: "berry_sunset",
    skyTop: "#f472b6",
    skyBot: "#fce7f3",
    hillBack: "#fde68a",
    hillFront: "#fbbf24",
    accent: "#db2777",
  },
];

const OPTION_BADGE_COLORS = ["#3b82f6", "#f59e0b", "#a855f7", "#ec4899"];

const OP_LABELS = {
  uz: {
    add: "QOʻSHISH",
    sub: "AYIRISH",
    mul: "KOʻPAYTIRISH",
    div: "BOʻLISH",
    multi: "KOʻP AMALLI",
    mixed: "ARALASH MATEMATIKA",
  },
  en: {
    add: "ADDITION",
    sub: "SUBTRACTION",
    mul: "MULTIPLICATION",
    div: "DIVISION",
    multi: "MULTI-STEP",
    mixed: "MIXED MATH",
  },
};

const OP_SYMBOLS = {
  add: "+",
  sub: "-",
  mul: "×",
  div: "÷",
};

function drawCloud(ctx, x, y, sc, alpha = 0.86) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#dbeafe";
  ctx.beginPath();
  ctx.roundRect(-78, 14, 156, 28, 14);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.arc(-44, 10, 30, 0, Math.PI * 2);
  ctx.arc(46, 8, 32, 0, Math.PI * 2);
  ctx.roundRect(-78, 8, 156, 28, 14);
  ctx.fill();
  ctx.restore();
}

export function renderMathBackdrop(ctx, t, paletteIdx = 0) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isWide = W >= H * 1.1;
  const pal = PALETTES[Math.abs(paletteIdx) % PALETTES.length];

  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.75, pal.skyBot);
  skyGrad.addColorStop(1, "#ffffff");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // Cheerful sun
  const sunX = isWide ? W * 0.78 : W * 0.82;
  const sunY = isWide ? H * 0.20 : H * 0.11;
  const sunR = Math.min(W, H) * 0.055;
  ctx.save();
  ctx.fillStyle = "rgba(253, 224, 71, 0.28)";
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting clouds
  const cloudSc = Math.min(W, H) / 1080;
  for (let i = 0; i < 4; i++) {
    const speed = 14 + i * 5;
    const span = W + 280;
    const cx = (((i * 0.27 * span + t * speed) % span) + span) % span - 140;
    const cy = H * (0.09 + (i % 3) * 0.065);
    drawCloud(ctx, cx, cy, cloudSc * (0.8 + (i % 2) * 0.25), 0.78);
  }

  // Subtle decorative faint math symbols drifting softly in upper sky
  const bgSyms = ["+", "−", "×", "÷", "="];
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.font = `900 ${Math.round(Math.min(W, H) * 0.055)}px ${FONT_FAMILY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 6; i++) {
    const sx = W * (0.1 + i * 0.16);
    const sy = H * (0.24 + (i % 2) * 0.14) + Math.sin(t * 0.9 + i * 1.3) * 10;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(t * 0.5 + i) * 0.18);
    ctx.fillText(bgSyms[i % bgSyms.length], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Rolling pastel hills at the bottom
  const hillBase = isWide ? H * 0.85 : H * 0.88;
  ctx.fillStyle = pal.hillBack;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, hillBase);
  ctx.quadraticCurveTo(W * 0.28, hillBase - H * 0.07, W * 0.55, hillBase - H * 0.01);
  ctx.quadraticCurveTo(W * 0.82, hillBase + H * 0.04, W, hillBase - H * 0.05);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.hillFront;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, hillBase + H * 0.03);
  ctx.quadraticCurveTo(W * 0.35, hillBase - H * 0.02, W * 0.68, hillBase + H * 0.04);
  ctx.quadraticCurveTo(W * 0.88, hillBase + H * 0.07, W, hillBase + H * 0.02);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  return pal;
}

function drawChannelBadge(ctx, W, H, sc, safeTop, isWide, label = "TinyMind123") {
  ctx.save();
  const fontSize = Math.round(18 * sc);
  ctx.font = `900 ${fontSize}px ${FONT_FAMILY}`;
  const textW = ctx.measureText(label).width;
  const starR = 8 * sc;
  const padX = 14 * sc;
  const gap = 8 * sc;
  const h = 36 * sc;
  const w = padX * 2 + starR * 2 + gap + textW;
  const x = isWide || safeTop > 0 ? 20 : W / 2 - w / 2;
  const cy = isWide || safeTop > 0 ? H - h / 2 - 16 : 64 * sc;
  const y = cy - h / 2;

  ctx.fillStyle = "rgba(15, 23, 42, 0.56)";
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

function drawHudStrip(ctx, W, sc, y, timeline, activeItem, prob, isWide) {
  const lang = timeline.lang === "en" ? "en" : "uz";
  const mode = timeline.mode || "short";
  const total = timeline.problems?.length || 1;
  const pIdx = prob ? prob.index : 0;
  const score = activeItem?.scoreAfter ?? 0;

  const opKey = prob?.primaryOp || timeline.opsArg || "mixed";
  const opTitle = OP_LABELS[lang][opKey] || (lang === "en" ? "MATH QUIZ" : "MATEMATIKA");

  if (mode === "short") {
    const shortTag = lang === "en" ? "QUICK MATH QUIZ" : "TEZ HISOBLA!";
    drawWrappedPill(ctx, W / 2, y, `${shortTag} • ${opTitle}`, "#0f172a", "#ffd43b", "#ffffff", Math.round(24 * sc), W * 0.72, "star");
    return;
  }

  const sidePad = isWide ? 60 : 48;
  const leftX = sidePad + 86 * sc;
  const rightX = W - sidePad - 86 * sc;
  drawWrappedPill(ctx, leftX, y, `${pIdx + 1} / ${total}`, "rgba(15, 23, 42, 0.84)", "#ffffff", "#ffffff", Math.round(24 * sc), 180 * sc);
  drawWrappedPill(ctx, W / 2, y, opTitle, "rgba(255, 255, 255, 0.94)", "#0f172a", "#0f172a", Math.round(24 * sc), W * 0.42);
  drawWrappedPill(ctx, rightX, y, `${score}`, "rgba(15, 23, 42, 0.84)", "#ffd43b", "#ffffff", Math.round(24 * sc), 170 * sc, "star");
}

function drawVisualItem(ctx, theme, x, y, r, colorFill, colorStroke, alpha = 1, crossed = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;

  if (theme === "stars") {
    drawMiniStar(ctx, 0, 0, r * 1.05, r * 0.5, 0, colorFill, colorStroke);
  } else if (theme === "blocks") {
    ctx.fillStyle = colorFill;
    ctx.strokeStyle = colorStroke;
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.roundRect(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76, r * 0.35);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.38)";
    ctx.beginPath();
    ctx.roundRect(-r * 0.55, -r * 0.55, r * 0.65, r * 0.35, r * 0.15);
    ctx.fill();
  } else if (theme === "candies") {
    ctx.fillStyle = colorFill;
    ctx.strokeStyle = colorStroke;
    ctx.lineWidth = Math.max(2, r * 0.14);
    // Side wrapper triangles
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.65, 0);
      ctx.lineTo(dir * r * 1.18, -r * 0.42);
      ctx.lineTo(dir * r * 1.18, r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 1.2);
    ctx.stroke();
  } else {
    // Apples
    ctx.fillStyle = colorFill;
    ctx.strokeStyle = colorStroke;
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stem + leaf
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = Math.max(2.5, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(r * 0.08, -r * 1.04);
    ctx.stroke();
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.ellipse(r * 0.32, -r * 0.82, r * 0.34, r * 0.16, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.15, r * 0.18, r * 0.28, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  if (crossed) {
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = Math.max(3, r * 0.22);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.72);
    ctx.lineTo(r * 0.72, r * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVisualAidPanel(ctx, box, prob, activeKind, phaseProgress, sc) {
  const { x, y, w, h } = box;
  const theme = prob.visualTheme || "apples";
  const op = prob.ops[0];
  const [a, b] = prob.operands;
  const ans = prob.answer;
  const isRevealed = activeKind === "reveal_answer" || activeKind === "outro";

  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 3 * sc;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26 * sc);
  ctx.fill();
  ctx.stroke();

  const padX = 28 * sc;
  const innerW = w - padX * 2;
  const innerH = h - 24 * sc;
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (op === "add") {
    const drawGroup = (count, gx, gy, gw, gh, fill, stroke) => {
      if (count <= 0) return;
      const cols = Math.min(count, count <= 4 ? count : count <= 8 ? 4 : 5);
      const rows = Math.ceil(count / cols);
      const r = Math.min(24 * sc, (gw / Math.max(1, cols)) * 0.34, (gh / Math.max(1, rows)) * 0.34);
      const stepX = r * 2.45;
      const stepY = r * 2.35;
      for (let i = 0; i < count; i++) {
        const rr = Math.floor(i / cols);
        const cc = i % cols;
        const rowLen = Math.min(cols, count - rr * cols);
        const ix = gx + (cc - (rowLen - 1) / 2) * stepX;
        const iy = gy + (rr - (rows - 1) / 2) * stepY;
        drawVisualItem(ctx, theme, ix, iy, r, fill, stroke);
      }
    };

    const sep = isRevealed ? 0.16 : 0.24;
    drawGroup(a, cx - innerW * sep, cy, innerW * 0.40, innerH, "#ef4444", "#7f1d1d");
    drawOutlinedText(ctx, "+", cx, cy, Math.round(44 * sc), "#f97316", "#0f172a");
    drawGroup(b, cx + innerW * sep, cy, innerW * 0.40, innerH, "#3b82f6", "#1e3a8a");
  } else if (op === "sub") {
    const cols = Math.min(a, a <= 6 ? a : 10);
    const rows = Math.ceil(a / cols);
    const r = Math.min(23 * sc, (innerW / Math.max(1, cols)) * 0.35, (innerH / Math.max(1, rows)) * 0.35);
    const stepX = r * 2.45;
    const stepY = r * 2.35;
    const crossActive = activeKind === "question_wait" || isRevealed;
    for (let i = 0; i < a; i++) {
      const rr = Math.floor(i / cols);
      const cc = i % cols;
      const rowLen = Math.min(cols, a - rr * cols);
      const ix = cx + (cc - (rowLen - 1) / 2) * stepX;
      const iy = cy + (rr - (rows - 1) / 2) * stepY;
      const isRemoved = i >= ans;
      const alpha = isRemoved && crossActive ? 0.30 : 1.0;
      drawVisualItem(ctx, theme, ix, iy, r, "#ef4444", "#7f1d1d", alpha, isRemoved && crossActive);
    }
  } else if (op === "mul") {
    const cols = b;
    const rows = a;
    const r = Math.min(22 * sc, (innerW / Math.max(1, cols)) * 0.34, (innerH / Math.max(1, rows)) * 0.34);
    const stepX = r * 2.4;
    const stepY = r * 2.25;
    for (let rr = 0; rr < rows; rr++) {
      const ry = cy + (rr - (rows - 1) / 2) * stepY;
      ctx.fillStyle = rr % 2 === 0 ? "rgba(59, 130, 246, 0.10)" : "rgba(245, 158, 11, 0.12)";
      ctx.beginPath();
      ctx.roundRect(cx - ((cols - 1) * stepX) / 2 - r * 1.2, ry - r * 1.05, (cols - 1) * stepX + r * 2.4, r * 2.1, r);
      ctx.fill();
      for (let cc = 0; cc < cols; cc++) {
        const ix = cx + (cc - (cols - 1) / 2) * stepX;
        drawVisualItem(ctx, theme, ix, ry, r * 0.9, "#fbbf24", "#78350f");
      }
    }
  } else if (op === "div") {
    if (isRevealed) {
      // Show b baskets each holding `ans` items
      const basketW = Math.min(180 * sc, (innerW - (b - 1) * 16 * sc) / Math.max(1, b));
      const basketH = innerH * 0.86;
      const gap = 16 * sc;
      const totalBW = b * basketW + (b - 1) * gap;
      for (let g = 0; g < b; g++) {
        const bx = cx - totalBW / 2 + g * (basketW + gap);
        const by = cy - basketH / 2;
        ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 3 * sc;
        ctx.beginPath();
        ctx.roundRect(bx, by, basketW, basketH, 18 * sc);
        ctx.fill();
        ctx.stroke();

        const cols = Math.min(ans, ans <= 4 ? 2 : 3);
        const rows = Math.ceil(ans / cols);
        const r = Math.min(18 * sc, (basketW / Math.max(1, cols)) * 0.34, (basketH / Math.max(1, rows)) * 0.34);
        for (let k = 0; k < ans; k++) {
          const rr = Math.floor(k / cols);
          const cc = k % cols;
          const rowLen = Math.min(cols, ans - rr * cols);
          const ix = bx + basketW / 2 + (cc - (rowLen - 1) / 2) * r * 2.3;
          const iy = by + basketH / 2 + (rr - (rows - 1) / 2) * r * 2.2;
          drawVisualItem(ctx, theme, ix, iy, r, "#ef4444", "#7f1d1d");
        }
      }
    } else {
      // Before reveal: show `a` items above `b` empty baskets
      const cols = Math.min(a, 10);
      const rows = Math.ceil(a / cols);
      const topH = innerH * 0.52;
      const r = Math.min(17 * sc, (innerW / Math.max(1, cols)) * 0.34, (topH / Math.max(1, rows)) * 0.34);
      for (let i = 0; i < a; i++) {
        const rr = Math.floor(i / cols);
        const cc = i % cols;
        const rowLen = Math.min(cols, a - rr * cols);
        const ix = cx + (cc - (rowLen - 1) / 2) * r * 2.4;
        const iy = y + 18 * sc + topH * 0.5 + (rr - (rows - 1) / 2) * r * 2.2;
        drawVisualItem(ctx, theme, ix, iy, r, "#ef4444", "#7f1d1d");
      }
      const basketW = Math.min(140 * sc, (innerW - (b - 1) * 16 * sc) / Math.max(1, b));
      const basketH = innerH * 0.34;
      const gap = 16 * sc;
      const totalBW = b * basketW + (b - 1) * gap;
      for (let g = 0; g < b; g++) {
        const bx = cx - totalBW / 2 + g * (basketW + gap);
        const by = y + h - 18 * sc - basketH;
        ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 2.5 * sc;
        ctx.beginPath();
        ctx.roundRect(bx, by, basketW, basketH, 14 * sc);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawEquationCard(ctx, box, prob, activeItem, t, sc) {
  const { x, y, w, h } = box;
  const isRevealed = activeItem?.kind === "reveal_answer" || activeItem?.kind === "outro";
  const revealDt = isRevealed ? Math.max(0, t - activeItem.start) : 0;
  const ansPop = isRevealed ? easeOutBack(clamp01(revealDt / 0.32)) : 1;

  ctx.save();
  // Solid drop shadow (fast in Skia)
  ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
  ctx.beginPath();
  ctx.roundRect(x, y + 10 * sc, w, h, 34 * sc);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = isRevealed ? "#22c55e" : "#0f172a";
  ctx.lineWidth = 6 * sc;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 34 * sc);
  ctx.fill();
  ctx.stroke();

  // Build token descriptors
  const tokens = [];
  tokens.push({ text: String(prob.operands[0]), role: "operand", tokenIndex: 0 });
  for (let i = 0; i < prob.ops.length; i++) {
    tokens.push({ text: OP_SYMBOLS[prob.ops[i]], role: "op", tokenIndex: 1 + i * 2 });
    tokens.push({ text: String(prob.operands[i + 1]), role: "operand", tokenIndex: 2 + i * 2 });
  }
  tokens.push({ text: "=", role: "eq", tokenIndex: -1 });
  tokens.push({
    text: isRevealed ? String(prob.answer) : "?",
    role: isRevealed ? "answer" : "unknown",
    tokenIndex: -2,
  });

  // Fit font size dynamically to card width
  const baseFont = prob.ops.length > 1 ? 82 * sc : 108 * sc;
  let fontSize = Math.round(baseFont);
  const maxInnerW = w - 72 * sc;
  const tokGap = Math.round(fontSize * 0.26);

  const measureTokens = (fs) => {
    ctx.font = `900 ${fs}px ${FONT_FAMILY}`;
    const gap = Math.round(fs * 0.24);
    const widths = tokens.map((tk) => ctx.measureText(tk.text).width + (tk.role === "unknown" || tk.role === "answer" ? fs * 0.22 : 0));
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tokens.length - 1);
    return { widths, gap, totalW };
  };

  let m = measureTokens(fontSize);
  while (m.totalW > maxInnerW && fontSize > 38) {
    fontSize -= 4;
    m = measureTokens(fontSize);
  }

  const tokenCues = activeItem?.kind === "question_speak" ? activeItem.tokenCues || [] : [];
  let curX = x + w / 2 - m.totalW / 2;
  const cy = y + h / 2 + 2 * sc;

  tokens.forEach((tk, idx) => {
    const tw = m.widths[idx];
    const tcx = curX + tw / 2;
    curX += tw + m.gap;

    let scale = 1.0;
    const isCueActive = tokenCues.some((c) => c.tokenIndex === tk.tokenIndex && t >= c.start && t <= c.end);
    if (isCueActive) {
      scale = 1.18;
    } else if (tk.role === "unknown" && activeItem?.kind === "question_wait") {
      scale = 1 + Math.sin(t * 7) * 0.08;
    } else if (tk.role === "answer") {
      scale = ansPop;
    }

    let fill = "#0f172a";
    let stroke = "#0f172a";
    if (tk.role === "op") {
      fill = "#f97316";
      stroke = "#7c2d12";
    } else if (tk.role === "eq") {
      fill = "#475569";
      stroke = "#0f172a";
    } else if (tk.role === "unknown") {
      fill = "#ec4899";
      stroke = "#831843";
    } else if (tk.role === "answer") {
      fill = "#22c55e";
      stroke = "#14532d";
    } else {
      fill = isCueActive ? "#2563eb" : "#1e293b";
      stroke = "#0f172a";
    }

    if (tk.role === "unknown" || tk.role === "answer") {
      const boxW = Math.max(tw, fontSize * 0.86);
      const boxH = fontSize * 1.16;
      ctx.save();
      ctx.translate(tcx, cy);
      ctx.scale(scale, scale);
      ctx.fillStyle = tk.role === "answer" ? "#dcfce7" : "#fdf2f8";
      ctx.strokeStyle = tk.role === "answer" ? "#16a34a" : "#ec4899";
      ctx.lineWidth = Math.max(3, 4.5 * sc);
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 20 * sc);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (tk.role === "op" || tk.role === "eq") {
      drawOutlinedText(ctx, tk.text, tcx, cy, fontSize, fill, "#ffffff", scale);
    } else {
      drawOutlinedText(ctx, tk.text, tcx, cy, fontSize, fill, tk.role === "answer" || tk.role === "unknown" ? "#ffffff" : "#ffffff", scale);
    }
  });

  ctx.restore();
}

function drawTimerWidget(ctx, cx, cy, r, activeItem, t, lang, sc) {
  if (!activeItem) return;

  if (activeItem.kind === "question_wait") {
    const dur = Math.max(0.2, activeItem.end - activeItem.start);
    const elapsed = clamp01((t - activeItem.start) / dur);
    const steps = Math.max(1, activeItem.waitSeconds || 3);
    const stepFrac = elapsed * steps;
    const digit = Math.max(1, steps - Math.floor(stepFrac));
    const within = stepFrac - Math.floor(stepFrac);
    const pop = within < 0.25 ? 1 + (1 - within / 0.25) * 0.22 : 1;

    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 12 * sc;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 10 * sc, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = digit === 1 ? "#f97316" : "#ffd43b";
    ctx.lineWidth = 12 * sc;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, r - 10 * sc, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - elapsed));
    ctx.stroke();

    drawOutlinedText(ctx, String(digit), cx, cy + 2 * sc, Math.round(r * 0.92), "#ffffff", "#0f172a", pop);
    ctx.restore();
  } else if (activeItem.kind === "question_speak") {
    const pulse = 1 + Math.sin(t * 8) * 0.05;
    const label = lang === "en" ? "LISTEN!" : "TINGLANG!";
    drawWrappedPill(ctx, cx, cy, label, "#0f172a", "#38bdf8", "#ffffff", Math.round(28 * sc * pulse), 260 * sc);
  } else if (activeItem.kind === "reveal_answer" || activeItem.kind === "outro") {
    const label = lang === "en" ? "GREAT JOB!" : "BARAKALLA!";
    const dt = Math.max(0, t - activeItem.start);
    const pop = easeOutBack(clamp01(dt / 0.28));
    drawWrappedPill(ctx, cx, cy, label, "#16a34a", "#ffffff", "#ffd43b", Math.round(30 * sc * pop), 300 * sc, "star");
  }
}

function drawCheckmark(ctx, cx, cy, r, sc) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#15803d";
  ctx.lineWidth = 3 * sc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#16a34a";
  ctx.lineWidth = Math.max(3, 5.5 * sc);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.04);
  ctx.lineTo(cx - r * 0.10, cy + r * 0.36);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawOptionCards(ctx, rects, prob, activeItem, itemStartTime, t, sc) {
  const options = prob.options || [];
  const isRevealed = activeItem?.kind === "reveal_answer" || activeItem?.kind === "outro";
  const revealDt = isRevealed ? Math.max(0, t - activeItem.start) : 0;
  const optionCues = activeItem?.kind === "question_speak" ? activeItem.optionCues || [] : [];
  const itemLocalT = Math.max(0, t - itemStartTime);

  let burstTarget = null;

  options.forEach((opt, idx) => {
    const rect = rects[idx];
    if (!rect) return;
    const entryP = easeOutBack(clamp01((itemLocalT - idx * 0.09) / 0.28));
    const isCue = optionCues.some((c) => c.optionIndex === idx && t >= c.start && t <= c.end);

    let cardScale = entryP;
    let alpha = clamp01((itemLocalT - idx * 0.09) / 0.15);
    let bg = "#ffffff";
    let border = "#0f172a";
    let valColor = "#0f172a";
    let badgeBg = OPTION_BADGE_COLORS[idx % OPTION_BADGE_COLORS.length];

    if (isCue) {
      cardScale *= 1.06;
      border = "#f59e0b";
      bg = "#fef9c3";
    }

    if (isRevealed) {
      if (opt.isCorrect) {
        const winPop = 1 + 0.07 * easeOutBack(clamp01(revealDt / 0.32));
        cardScale *= winPop;
        bg = "#22c55e";
        border = "#14532d";
        valColor = "#ffffff";
        badgeBg = "#15803d";
        burstTarget = { cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2 };
      } else {
        alpha *= 0.40;
        bg = "#e2e8f0";
        border = "#64748b";
        valColor = "#475569";
      }
    }

    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(cardScale, cardScale);

    // Tactile 3D-like bottom shadow
    ctx.fillStyle = isRevealed && opt.isCorrect ? "#14532d" : "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.roundRect(-rect.w / 2, -rect.h / 2 + 8 * sc, rect.w, rect.h, 28 * sc);
    ctx.fill();

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = (isRevealed && opt.isCorrect ? 6 : 4.5) * sc;
    ctx.beginPath();
    ctx.roundRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 28 * sc);
    ctx.fill();
    ctx.stroke();

    // Letter badge circle
    const isRowCard = rect.w > rect.h * 1.9;
    const badgeR = Math.min(rect.h * 0.34, 44 * sc);
    const badgeX = isRowCard ? -rect.w / 2 + badgeR + 28 * sc : -rect.w / 2 + badgeR + 20 * sc;
    const badgeY = isRowCard ? 0 : -rect.h / 2 + badgeR + 18 * sc;

    ctx.fillStyle = badgeBg;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.5 * sc;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${Math.round(badgeR * 1.08)}px ${FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(opt.letter, badgeX, badgeY + 1);

    // Option numeric value (dynamically fit to card width)
    const valX = isRowCard ? 28 * sc : 0;
    const valY = isRowCard ? 2 * sc : 16 * sc;
    const valText = String(opt.value);
    let valFont = Math.round(Math.min(rect.h * 0.54, 86 * sc));
    const maxValW = isRowCard ? rect.w - badgeR * 2 - 80 * sc : rect.w - 44 * sc;
    ctx.font = `900 ${valFont}px ${FONT_FAMILY}`;
    while (ctx.measureText(valText).width > maxValW && valFont > 28) {
      valFont -= 4;
      ctx.font = `900 ${valFont}px ${FONT_FAMILY}`;
    }
    ctx.fillStyle = valColor;
    ctx.fillText(valText, valX, valY);

    if (isRevealed && opt.isCorrect) {
      drawCheckmark(ctx, rect.w / 2 - 28 * sc, -rect.h / 2 + 28 * sc, 24 * sc, sc);
    }
    ctx.restore();
  });

  if (burstTarget && isRevealed) {
    drawCelebrationBurst(ctx, burstTarget.cx, burstTarget.cy, sc, revealDt, "#ffd43b");
  }
}

function computeOptionRects(W, H, layout, choicesCount, hasVisualAid) {
  const { isWide, sc } = layout;
  const rects = [];

  if (isWide) {
    const areaTop = hasVisualAid ? H * 0.67 : H * 0.59;
    const areaBot = H - 62 * sc;
    const cardH = Math.min(240 * sc, areaBot - areaTop);
    const gap = 30 * sc;
    const maxRowW = W - 120 * sc;
    const cardW = Math.min(choicesCount === 3 ? 440 * sc : 370 * sc, (maxRowW - (choicesCount - 1) * gap) / choicesCount);
    const totalW = choicesCount * cardW + (choicesCount - 1) * gap;
    const startX = W / 2 - totalW / 2;
    const y = areaTop + (areaBot - areaTop - cardH) / 2;
    for (let i = 0; i < choicesCount; i++) {
      rects.push({ x: startX + i * (cardW + gap), y, w: cardW, h: cardH });
    }
    return rects;
  }

  // Vertical (9:16): keep bottom >= 225px clear for YouTube Shorts UI
  const botLimit = H - 225 * sc;
  if (choicesCount === 3) {
    const topY = hasVisualAid ? H * 0.565 : H * 0.525;
    const gap = 24 * sc;
    const availH = botLimit - topY;
    const cardH = Math.min(148 * sc, (availH - 2 * gap) / 3);
    const cardW = Math.min(820 * sc, W - 130 * sc);
    const x = W / 2 - cardW / 2;
    for (let i = 0; i < 3; i++) {
      rects.push({ x, y: topY + i * (cardH + gap), w: cardW, h: cardH });
    }
  } else {
    const topY = hasVisualAid ? H * 0.58 : H * 0.54;
    const gapX = 28 * sc;
    const gapY = 26 * sc;
    const availH = botLimit - topY;
    const cardH = Math.min(200 * sc, (availH - gapY) / 2);
    const cardW = Math.min(430 * sc, (W - 120 * sc - gapX) / 2);
    const startX = W / 2 - cardW - gapX / 2;
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2);
      const c = i % 2;
      rects.push({ x: startX + c * (cardW + gapX), y: topY + r * (cardH + gapY), w: cardW, h: cardH });
    }
  }
  return rects;
}

function drawSplashCard(ctx, W, H, sc, title, subtitle, t, itemStart, accent = "#ffd43b", showParty = true) {
  const dt = Math.max(0, t - itemStart);
  const pop = easeOutBack(clamp01(dt / 0.38));

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(pop, pop);

  const cardW = Math.min(W * 0.84, 920 * sc);
  const cardH = Math.min(H * 0.44, 460 * sc);

  ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2 + 12 * sc, cardW, cardH, 38 * sc);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6 * sc;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 38 * sc);
  ctx.fill();
  ctx.stroke();

  if (showParty) {
    drawPartyCone(ctx, -cardW * 0.34, -cardH * 0.22, 48 * sc);
    drawPartyCone(ctx, cardW * 0.34, -cardH * 0.22, 48 * sc);
  }
  drawMiniStar(ctx, 0, -cardH * 0.26, 32 * sc, 15 * sc, t * 0.8, accent, "#0f172a");

  drawOutlinedText(ctx, title, 0, -cardH * 0.01, Math.round(58 * sc), "#2563eb", "#ffffff");
  if (subtitle) {
    drawWrappedPill(ctx, 0, cardH * 0.23, subtitle, "#0f172a", "#ffd43b", "#ffffff", Math.round(28 * sc), cardW * 0.86);
  }
  ctx.restore();

  drawCelebrationBurst(ctx, W / 2, H / 2, sc, dt, accent);
}

export function renderMathFrame(ctx, t, timeline) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const isWide = W >= H * 1.1;
  const safeTop = typeof timeline?._safeTop === "number" ? timeline._safeTop : 0;
  const sc = isWide
    ? Math.max(0.58, Math.min(1.08, Math.min(W / 1920, H / 1080)))
    : Math.max(0.50, Math.min(1.12, Math.min(W / 1080, H / 1920)));
  const layout = { isWide, sc, safeTop };

  const items = timeline?.items || [];
  const activeItem = items.find((it) => t >= it.start && t <= it.end) || items[items.length - 1] || null;
  const probIdx = activeItem?.problemIndex;
  const prob = typeof probIdx === "number" ? timeline.problems?.[probIdx] : null;
  const lang = timeline?.lang === "en" ? "en" : "uz";
  const paletteIdx = typeof probIdx === "number" ? probIdx : 0;

  renderMathBackdrop(ctx, t, paletteIdx);
  drawChannelBadge(ctx, W, H, sc, safeTop, isWide);

  const hudY = isWide ? Math.max(66 * sc, safeTop + 34 * sc) : Math.max(146 * sc, safeTop + 44 * sc);

  // Fullscreen intro / milestone / outro cards for long mode (and milestone)
  if (activeItem && (activeItem.kind === "milestone" || (timeline.mode === "long" && (activeItem.kind === "hook" || activeItem.kind === "outro")))) {
    drawHudStrip(ctx, W, sc, hudY, timeline, activeItem, prob, isWide);
    const total = timeline.problems?.length || 1;
    let subtitle = "";
    if (activeItem.kind === "hook") {
      const chStr = (timeline.choicesCount || 3) >= 4 ? "A, B, C, OR D" : "A, B, OR C";
      subtitle = lang === "en" ? `${total} QUESTIONS • PICK ${chStr}` : `${total} TA SAVOL • TOʻGʻRI VARIANTNI TOP!`;
    } else if (activeItem.kind === "milestone") {
      subtitle = lang === "en" ? "KEEP GOING! NEXT ROUND" : "DAVOM ETAMIZ!";
    } else {
      subtitle = lang === "en" ? `${total} / ${total} COMPLETED!` : `${total} / ${total} BAJARILDI!`;
    }
    drawSplashCard(ctx, W, H, sc, activeItem.display || "MATH QUIZ", subtitle, t, activeItem.start);
    return;
  }

  if (!prob) return;

  drawHudStrip(ctx, W, sc, hudY, timeline, activeItem, prob, isWide);

  const hasVisualAid = Boolean(prob.visualAid);

  // Find when this problem started on screen so option pop-in animates once per problem
  const firstSpeakForProb = items.find((it) => it.problemIndex === prob.index);
  const probStart = firstSpeakForProb ? firstSpeakForProb.start : 0;

  if (isWide) {
    // Horizontal 16:9 layout
    const eqW = hasVisualAid ? 1140 * sc : 1240 * sc;
    const eqH = hasVisualAid ? 225 * sc : 320 * sc;
    const eqX = 110 * sc;
    const eqY = hudY + (hasVisualAid ? 56 * sc : 96 * sc);
    drawEquationCard(ctx, { x: eqX, y: eqY, w: eqW, h: eqH }, prob, activeItem, t, sc);

    if (hasVisualAid) {
      drawVisualAidPanel(ctx, { x: eqX, y: eqY + eqH + 22 * sc, w: eqW, h: 245 * sc }, prob, activeItem.kind, 0, sc);
    }

    const timerCx = eqX + eqW + (W - (eqX + eqW)) / 2;
    const timerCy = hasVisualAid ? eqY + 230 * sc : eqY + eqH / 2;
    drawTimerWidget(ctx, timerCx, timerCy, 96 * sc, activeItem, t, lang, sc);
  } else {
    // Vertical 9:16 layout
    const eqW = Math.min(940 * sc, W - 96 * sc);
    const eqH = hasVisualAid ? 220 * sc : 280 * sc;
    const eqX = W / 2 - eqW / 2;
    const eqY = hudY + (hasVisualAid ? 56 * sc : 96 * sc);
    drawEquationCard(ctx, { x: eqX, y: eqY, w: eqW, h: eqH }, prob, activeItem, t, sc);

    if (hasVisualAid) {
      const aidY = eqY + eqH + 22 * sc;
      const aidH = 270 * sc;
      drawVisualAidPanel(ctx, { x: eqX, y: aidY, w: eqW, h: aidH }, prob, activeItem.kind, 0, sc);
      drawTimerWidget(ctx, W / 2, aidY + aidH + 92 * sc, 72 * sc, activeItem, t, lang, sc);
    } else {
      drawTimerWidget(ctx, W / 2, eqY + eqH + 145 * sc, 82 * sc, activeItem, t, lang, sc);
    }
  }

  const optRects = computeOptionRects(W, H, layout, (prob.options || []).length, hasVisualAid);
  drawOptionCards(ctx, optRects, prob, activeItem, probStart, t, sc);
}
