import {
  drawRadialBg,
  drawMascot,
  drawBadgePill,
  drawGoldBar,
  drawEiffelTower,
} from "./art.js";
import {
  drawRealGlobe,
  drawEuropeCard,
  drawCentralAsiaCard,
  drawUzbekistanGoldMap,
} from "./maps.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function drawFlagUz(ctx, x, y, w = 130, h = 72) {
  ctx.save();
  ctx.translate(x - w / 2, y - h / 2);
  const sh = h / 3;
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(0, 0, w, sh);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(0, sh - 2, w, 4);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, sh + 2, w, sh - 4);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(0, sh * 2 - 2, w, 4);
  ctx.fillStyle = "#10b981";
  ctx.fillRect(0, sh * 2 + 2, w, sh - 2);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, w, h);
  ctx.restore();
}

export function renderFactsCanvas(ctx, t, cue, speaking) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const scene = cue ? cue.scene : "hook";
  const localT = cue ? Math.max(0, t - cue.start) : 0;
  const dur = cue ? Math.max(0.2, cue.end - cue.start) : 1;
  const p = clamp01(localT / dur);

  // 1. Background by scene
  if (scene === "hook" || scene === "landlocked_globe") {
    drawRadialBg(ctx, W, H, "#0f172a", "#1e3a5f", t, 0.05);
  } else if (scene === "landlocked_maps") {
    drawRadialBg(ctx, W, H, "#132a4a", "#0f172a", t, 0.04);
  } else if (scene === "silk_road") {
    drawRadialBg(ctx, W, H, "#451a03", "#92400e", t, 0.07);
  } else if (scene === "uranium") {
    drawRadialBg(ctx, W, H, "#052e16", "#064e3b", t, 0.06);
  } else if (scene === "gold_map" || scene === "muruntau_pit") {
    drawRadialBg(ctx, W, H, "#422006", "#78350f", t, 0.08);
  } else if (scene === "reserves") {
    drawRadialBg(ctx, W, H, "#1e293b", "#0f172a", t, 0.05);
  } else {
    drawRadialBg(ctx, W, H, "#0f172a", "#1e1b4b", t, 0.07);
  }

  // 2. Scene Graphics
  if (scene === "hook") {
    const scale = lerp(0.88, 1.04, clamp01(p * 1.4));
    const lon = -64 + Math.sin(t * 0.8) * 6;
    ctx.save();
    ctx.translate(W / 2, 760);
    ctx.scale(scale, scale);
    drawRealGlobe(ctx, 0, 0, 310, [lon, -38], t, false);
    ctx.restore();

    drawFlagUz(ctx, W / 2, 370, 140, 78);
    drawBadgePill(ctx, W / 2, 1145, "UZBEKISTAN", "#fbbf24", "#0f172a", "#ffffff", 34);

    // 5 floating teaser badges
    const icons = ["2X BORDERS", "#3 SILK", "#5 URANIUM", "130T GOLD", "80%+ RESERVES"];
    icons.forEach((lbl, idx) => {
      const appear = clamp01((p - idx * 0.14) / 0.16);
      if (appear <= 0) return;
      const bx = 200 + (idx % 3) * 340;
      const by = idx < 3 ? 1235 : 1315;
      const offsetX = idx >= 3 ? 170 : 0;
      ctx.save();
      ctx.globalAlpha = appear;
      drawBadgePill(ctx, bx + offsetX, by, lbl, "#0f172a", "#38bdf8", "#38bdf8", 20);
      ctx.restore();
    });
  } else if (scene === "landlocked_globe") {
    drawRealGlobe(ctx, W / 2, 760, 320, [-38, -42], t, true);
    drawBadgePill(ctx, W / 2 - 220, 410, "LIECHTENSTEIN", "#ef4444", "#ffffff", "#ffffff", 22);
    drawBadgePill(ctx, W / 2 + 230, 410, "UZBEKISTAN", "#fbbf24", "#0f172a", "#ffffff", 22);
    drawBadgePill(ctx, W / 2, 1150, "ONLY 2 ON EARTH", "#0f172a", "#fbbf24", "#fbbf24", 30);
  } else if (scene === "landlocked_maps") {
    drawEuropeCard(ctx, 70, 340, 940, 400, t);
    drawCentralAsiaCard(ctx, 70, 775, 940, 505, t);
  } else if (scene === "silk_road") {
    // Podium (#1 China, #2 India, #3 Uzbekistan)
    const rise = clamp01(p * 2.2);
    ctx.save();
    // #2 India
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.roundRect(150, 770 - 160 * rise, 220, 160 * rise, 16);
    ctx.fill();
    // #1 China
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.roundRect(430, 770 - 230 * rise, 220, 230 * rise, 16);
    ctx.fill();
    // #3 Uzbekistan
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.roundRect(710, 770 - 130 * rise, 220, 130 * rise, 16);
    ctx.fill();

    if (rise > 0.7) {
      drawBadgePill(ctx, 260, 565, "#2 INDIA", "#0f172a", "#e2e8f0", "#94a3b8", 22);
      drawBadgePill(ctx, 540, 495, "#1 CHINA", "#0f172a", "#fbbf24", "#fbbf24", 24);
      drawBadgePill(ctx, 820, 595, "#3 UZBEKISTAN", "#0f172a", "#ffffff", "#fbbf24", 20);
    }
    ctx.restore();

    // Silk Road Desert Dunes + Caravan silhouette
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.moveTo(0, 1080);
    ctx.quadraticCurveTo(320, 990, 620, 1070);
    ctx.quadraticCurveTo(850, 1130, W, 1040);
    ctx.lineTo(W, 1360);
    ctx.lineTo(0, 1360);
    ctx.closePath();
    ctx.fill();

    // Animated Silk Road Camel Silhouettes
    const cx0 = lerp(-120, 920, p);
    for (let k = 0; k < 3; k++) {
      const x = cx0 - k * 145;
      const y = 1045 + Math.sin(t * 6 + k) * 4;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2); // body
      ctx.arc(-8, -16, 12, 0, Math.PI * 2); // hump 1
      ctx.arc(10, -14, 11, 0, Math.PI * 2); // hump 2
      ctx.fill();
      ctx.fillRect(-20, 8, 7, 26);
      ctx.fillRect(14, 8, 7, 26);
      // neck & head
      ctx.beginPath();
      ctx.moveTo(28, -4);
      ctx.lineTo(44, -24);
      ctx.lineTo(54, -22);
      ctx.lineTo(48, -12);
      ctx.lineTo(34, 6);
      ctx.fill();
      ctx.restore();
    }

    drawBadgePill(ctx, W / 2, 1200, "ANCIENT SILK ROAD HUB", "#0f172a", "#fde047", "#fbbf24", 28);
  } else if (scene === "uranium") {
    // Glowing animated Uranium atom
    ctx.save();
    ctx.translate(W / 2, 600);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3 + t * 0.45);
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 210, 74, 0, 0, Math.PI * 2);
      ctx.stroke();

      const ea = t * 3.5 + i * 2;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(Math.cos(ea) * 210, Math.sin(ea) * 74, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("U", 0, 2);
    ctx.restore();

    drawBadgePill(ctx, 260, 420, "RANK #5", "#ef4444", "#ffffff", "#ffffff", 26);
    drawBadgePill(ctx, 820, 420, "~7% GLOBAL", "#0f172a", "#34d399", "#34d399", 26);

    // Nuclear cooling towers + lit city homes skyline
    ctx.fillStyle = "#064e3b";
    ctx.fillRect(0, 1140, W, 220);

    // 2 Cooling Towers
    [230, 390].forEach((tx) => {
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(tx - 55, 1140);
      ctx.quadraticCurveTo(tx - 26, 1020, tx - 38, 940);
      ctx.lineTo(tx + 38, 940);
      ctx.quadraticCurveTo(tx + 26, 1020, tx + 55, 1140);
      ctx.closePath();
      ctx.fill();

      // Rising steam puffs
      for (let s = 0; s < 3; s++) {
        const sp = ((t * 0.6 + s * 0.33) % 1);
        ctx.fillStyle = `rgba(255,255,255,${(1 - sp) * 0.45})`;
        ctx.beginPath();
        ctx.arc(tx + Math.sin(t + s) * 14, 920 - sp * 110, 18 + sp * 24, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Lit houses
    for (let hx = 560; hx <= 920; hx += 115) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(hx, 1060, 82, 80);
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(hx - 8, 1060);
      ctx.lineTo(hx + 41, 1018);
      ctx.lineTo(hx + 90, 1060);
      ctx.closePath();
      ctx.fill();
      // Glowing warm windows
      ctx.fillStyle = "#fde047";
      ctx.fillRect(hx + 16, 1082, 20, 22);
      ctx.fillRect(hx + 48, 1082, 20, 22);
    }

    drawBadgePill(ctx, W / 2, 1240, "POWERS MILLIONS OF HOMES", "#0f172a", "#fde047", "#10b981", 26);
  } else if (scene === "gold_map") {
    // Real Uzbekistan map highlighting Navoiy / Kyzylkum & Tashkent + 130 Tons Gold Pyramid
    drawUzbekistanGoldMap(ctx, 110, 350, 860, 470);

    // Gold Pyramid
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const count = rows - r;
      for (let c = 0; c < count; c++) {
        const bx = W / 2 + (c - (count - 1) / 2) * 90;
        const by = 1120 - r * 36;
        drawGoldBar(ctx, bx, by, 84, 34);
      }
    }
    drawBadgePill(ctx, W / 2, 880, "130 TONS / YEAR", "#0f172a", "#fde047", "#fbbf24", 34);
    drawBadgePill(ctx, W / 2, 1220, "TOP 10 IN THE WORLD", "#f59e0b", "#0f172a", "#ffffff", 24);
  } else if (scene === "muruntau_pit") {
    // Stepped open-pit mine cross section + Eiffel Tower scale comparison!
    ctx.fillStyle = "#b45309";
    ctx.fillRect(0, 440, W, 920);

    // Stepped pit terraces carved into the desert
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const inset = s * 58;
      const topY = 480 + s * 105;
      ctx.fillStyle = s % 2 === 0 ? "#92400e" : "#78350f";
      ctx.fillRect(90 + inset, topY, W - 180 - inset * 2, 105);
    }
    // Pit floor
    ctx.fillStyle = "#451a03";
    ctx.fillRect(90 + steps * 58, 480 + steps * 105, W - 180 - steps * 116, 110);

    // Width ruler at top (3.5 km)
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(95, 420);
    ctx.lineTo(W - 95, 420);
    ctx.moveTo(95, 405);
    ctx.lineTo(95, 435);
    ctx.moveTo(W - 95, 405);
    ctx.lineTo(W - 95, 435);
    ctx.stroke();
    drawBadgePill(ctx, W / 2, 395, "3.5 KM WIDE", "#fbbf24", "#0f172a", "#ffffff", 26);

    // Eiffel Tower rising from the pit floor (330m vs 600m+ pit!)
    const towerScale = clamp01(p * 1.6);
    const floorY = 480 + steps * 105 + 60;
    drawEiffelTower(ctx, W / 2, floorY, 330 * towerScale);
    if (towerScale > 0.7) {
      drawBadgePill(ctx, W / 2, floorY - 365, "EIFFEL TOWER (330m)", "#0f172a", "#e2e8f0", "#38bdf8", 20);
    }

    // Depth vertical ruler on right (600m+)
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(920, 480);
    ctx.lineTo(920, floorY);
    ctx.stroke();
    drawBadgePill(ctx, 845, 760, "600m+ DEEP", "#ef4444", "#ffffff", "#ffffff", 24);
  } else if (scene === "reserves") {
    // Steel bank vault with gold bars + 80%+ radial ring
    ctx.save();
    ctx.translate(W / 2 - 170, 620);
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, 0, 182, 0, Math.PI * 2);
    ctx.fill();

    // Gold inside vault
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3 - r; c++) {
        drawGoldBar(ctx, (c - (2 - r) / 2) * 86, 86 - r * 35, 80, 32);
      }
    }

    // Swinging vault door on left
    ctx.fillStyle = "#64748b";
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(-185, 0, 34, 196, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 80%+ Donut Chart on right
    const fillProg = clamp01(p * 1.8) * 0.82;
    ctx.save();
    ctx.translate(W / 2 + 235, 620);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 36;
    ctx.beginPath();
    ctx.arc(0, 0, 130, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#fbbf24";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 130, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fillProg);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("80%+", 0, -6);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "800 22px Inter, sans-serif";
    ctx.fillText("IN GOLD", 0, 42);
    ctx.restore();

    // Bottom comparison: Central Bank buys domestic gold vs USD
    drawBadgePill(ctx, 290, 1040, "DOMESTIC GOLD", "#f59e0b", "#0f172a", "#ffffff", 26);
    drawBadgePill(ctx, 790, 1040, "LESS USD RELIANCE", "#1e293b", "#94a3b8", "#64748b", 24);
    drawBadgePill(ctx, W / 2, 1170, "CENTRAL BANK STRATEGY", "#0ea5e9", "#ffffff", "#ffffff", 28);
  } else if (scene === "cta") {
    const items = [
      ["1", "2X LANDLOCKED", "#ef4444"],
      ["2", "#3 SILK", "#f59e0b"],
      ["3", "#5 URANIUM", "#10b981"],
      ["4", "130T GOLD", "#fbbf24"],
      ["5", "80%+ RESERVES", "#38bdf8"],
    ];
    items.forEach(([num, label, col], idx) => {
      const ang = -Math.PI / 2 + (idx * Math.PI * 2) / 5 + Math.sin(t * 1.4) * 0.08;
      const rx = W / 2 + Math.cos(ang) * 305;
      const ry = 780 + Math.sin(ang) * 260;
      drawBadgePill(ctx, rx, ry, `#${num} • ${label}`, "#0f172a", col, col, 22);
    });
    drawMascot(ctx, W / 2, 790, 1.55, t, speaking, "wave");
    return;
  }

  // 3. Draw Atlas Mascot cleanly in bottom-right corner (never overlapping badges or captions!)
  drawMascot(ctx, 915, 1410, 1.32, t, speaking, "point");
}

