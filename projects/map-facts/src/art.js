/**
 * Original 2D vector art helpers: Atlas mascot, spinning globe,
 * accurate geographic outlines, gold bars, Eiffel Tower scale reference.
 */

export function drawRadialBg(ctx, W, H, topCol, botCol, t, rayAlpha = 0.06) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle rotating sunburst rays
  ctx.save();
  ctx.translate(W / 2, H * 0.44);
  ctx.rotate(t * 0.05);
  ctx.fillStyle = `rgba(255, 255, 255, ${rayAlpha})`;
  const rays = 16;
  for (let i = 0; i < rays; i++) {
    const a0 = (i * Math.PI * 2) / rays;
    const a1 = a0 + Math.PI / rays;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1500, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Original stylized guide mascot "Atlas" (glasses, teal explorer jacket, compass badge).
 */
export function drawMascot(ctx, x, y, scale = 1, t = 0, speaking = false, pose = "point") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.sin(t * 4) * 3;
  ctx.translate(0, bob);

  // Soft shadow
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 96, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = "#1e293b";
  ctx.strokeStyle = "#090d16";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-24, 52, 18, 42, 7);
  ctx.roundRect(6, 52, 18, 42, 7);
  ctx.fill();
  ctx.stroke();

  // Shoes
  ctx.fillStyle = "#f59e0b";
  ctx.beginPath();
  ctx.roundRect(-28, 84, 24, 13, 6);
  ctx.roundRect(4, 84, 24, 13, 6);
  ctx.fill();
  ctx.stroke();

  // Left arm (angled out & up clearly so hand isn't hidden behind head)
  ctx.save();
  ctx.translate(-34, 8);
  const armRot = pose === "point" ? 1.85 + Math.sin(t * 5) * 0.08 : 0.25 + Math.sin(t * 3) * 0.08;
  ctx.rotate(armRot);
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.roundRect(-8, 0, 16, 44, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fde0c8";
  ctx.beginPath();
  ctx.arc(0, 48, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right arm
  ctx.save();
  ctx.translate(34, 8);
  ctx.rotate(pose === "wave" ? -2.2 + Math.sin(t * 7) * 0.2 : -0.25 - Math.sin(t * 3) * 0.08);
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.roundRect(-8, 0, 16, 44, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fde0c8";
  ctx.beginPath();
  ctx.arc(0, 48, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Explorer Jacket Torso
  ctx.fillStyle = "#0284c7";
  ctx.beginPath();
  ctx.roundRect(-34, -4, 68, 62, 16);
  ctx.fill();
  ctx.stroke();

  // Inner white tee + compass pin
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(12, -4);
  ctx.lineTo(0, 26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(17, 16, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = "#fde0c8";
  ctx.beginPath();
  ctx.ellipse(0, -34, 30, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Stylish dark hair tuft
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.moveTo(-30, -38);
  ctx.quadraticCurveTo(-24, -72, 4, -70);
  ctx.quadraticCurveTo(32, -68, 30, -38);
  ctx.quadraticCurveTo(10, -52, -30, -38);
  ctx.fill();
  ctx.stroke();

  // Glasses frames
  const blink = Math.sin(t * 1.4) > 0.97;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
  ctx.beginPath();
  ctx.roundRect(-24, -44, 20, 16, 5);
  ctx.roundRect(4, -44, 20, 16, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -36);
  ctx.lineTo(4, -36);
  ctx.stroke();

  // Eyes
  if (blink) {
    ctx.beginPath();
    ctx.moveTo(-19, -36);
    ctx.lineTo(-9, -36);
    ctx.moveTo(9, -36);
    ctx.lineTo(19, -36);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-14, -36, 3.8, 0, Math.PI * 2);
    ctx.arc(14, -36, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lip-synced mouth
  const mouthOpen = speaking ? 4 + Math.abs(Math.sin(t * 22)) * 6 : 2;
  ctx.fillStyle = "#991b1b";
  ctx.beginPath();
  if (speaking) {
    ctx.ellipse(0, -16, 8, mouthOpen, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.arc(0, -20, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBadgePill(ctx, x, y, text, bg = "#0f172a", fg = "#ffffff", border = "#38bdf8", size = 26) {
  ctx.save();
  ctx.font = `900 ${size}px Inter, system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 40;
  const h = size + 24;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

/**
 * Stylized vector Globe centered on Eurasia/Central Asia with Uzbekistan highlighted.
 */
export function drawGlobe(ctx, cx, cy, r, t, showPins = false) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer glow
  const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.25);
  glow.addColorStop(0, "rgba(56, 189, 248, 0.35)");
  glow.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Ocean sphere
  const ocean = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  ocean.addColorStop(0, "#38bdf8");
  ocean.addColorStop(1, "#0369a1");
  ctx.fillStyle = ocean;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  // Subtle lat/lon grid
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(0, i * r * 0.34, r, r * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(12, Math.abs(i) * r * 0.36 + 20), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stylized Eurasia + Africa landmasses
  ctx.fillStyle = "#4ade80";
  ctx.strokeStyle = "#14532d";
  ctx.lineWidth = 2.5;

  // Europe
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.28);
  ctx.lineTo(-r * 0.25, -r * 0.52);
  ctx.lineTo(-r * 0.05, -r * 0.48);
  ctx.lineTo(-r * 0.02, -r * 0.2);
  ctx.lineTo(-r * 0.42, -r * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Africa
  ctx.beginPath();
  ctx.moveTo(-r * 0.48, -r * 0.05);
  ctx.lineTo(-r * 0.04, -r * 0.02);
  ctx.lineTo(r * 0.04, r * 0.3);
  ctx.lineTo(-r * 0.18, r * 0.65);
  ctx.lineTo(-r * 0.38, r * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Asia
  ctx.beginPath();
  ctx.moveTo(-r * 0.02, -r * 0.54);
  ctx.lineTo(r * 0.68, -r * 0.45);
  ctx.lineTo(r * 0.78, -r * 0.05);
  ctx.lineTo(r * 0.52, r * 0.26);
  ctx.lineTo(r * 0.22, r * 0.24);
  ctx.lineTo(r * 0.02, -r * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Highlighted Uzbekistan silhouette on globe
  const uzX = r * 0.22;
  const uzY = -r * 0.16;
  ctx.fillStyle = "#fbbf24";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(uzX - 34, uzY - 12);
  ctx.lineTo(uzX - 6, uzY - 16);
  ctx.lineTo(uzX + 28, uzY + 4);
  ctx.lineTo(uzX + 42, uzY + 2);
  ctx.lineTo(uzX + 34, uzY + 14);
  ctx.lineTo(uzX + 10, uzY + 18);
  ctx.lineTo(uzX - 26, uzY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Caspian Sea (to the west of Uzbekistan)
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.ellipse(uzX - 54, uzY + 4, 10, 24, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Globe outline
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  if (showPins) {
    const pulse = 1 + Math.sin(t * 7) * 0.1;
    // Pin 1: Liechtenstein
    drawMapPin(ctx, -r * 0.26, -r * 0.26, "#ef4444", "1", pulse);
    // Pin 2: Uzbekistan
    drawMapPin(ctx, r * 0.22, -r * 0.18, "#fbbf24", "2", pulse);
  }

  ctx.restore();
}

export function drawMapPin(ctx, x, y, color = "#ef4444", label = "!", scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -28, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(10, -14);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color === "#fbbf24" ? "#0f172a" : "#ffffff";
  ctx.font = "900 20px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, -28);
  ctx.restore();
}

/**
 * Clean recognizable Uzbekistan map polygon (scaled around center 0,0).
 */
export function drawUzbekistanShape(ctx, cx, cy, scale = 1, fill = "#fbbf24") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = fill;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 5 / scale;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-210, -85); // NW Ustyurt
  ctx.lineTo(-150, -90);
  ctx.lineTo(-132, -62); // Aral coast
  ctx.lineTo(-102, -68);
  ctx.lineTo(-75, -28);
  ctx.lineTo(-5, -45); // North Kyzylkum
  ctx.lineTo(65, -24);
  ctx.lineTo(115, -52); // Tashkent region
  ctx.lineTo(148, -32);
  ctx.lineTo(140, -10);
  ctx.lineTo(192, -16); // Fergana Valley East
  ctx.lineTo(205, 8);
  ctx.lineTo(158, 22);
  ctx.lineTo(122, 6);
  ctx.lineTo(95, 42); // Samarkand / Jizzakh
  ctx.lineTo(84, 96); // Surkhandarya South
  ctx.lineTo(54, 102);
  ctx.lineTo(16, 62); // Bukhara / Kashkadarya
  ctx.lineTo(-52, 22);
  ctx.lineTo(-108, 6); // Khorezm
  ctx.lineTo(-125, -22);
  ctx.lineTo(-175, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawGoldBar(ctx, x, y, w = 84, h = 34) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#f59e0b";
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 10, -h / 2);
  ctx.lineTo(w / 2 - 10, -h / 2);
  ctx.lineTo(w / 2, h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top gleam
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 14, -h / 2 + 5);
  ctx.lineTo(w / 2 - 14, -h / 2 + 5);
  ctx.lineTo(w / 2 - 18, -h / 2 + 14);
  ctx.lineTo(-w / 2 + 18, -h / 2 + 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawEiffelTower(ctx, x, bottomY, height = 280) {
  ctx.save();
  ctx.translate(x, bottomY);
  const w = height * 0.36;

  ctx.fillStyle = "#cbd5e1";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(-w * 0.18, -height * 0.45, -w * 0.04, -height * 0.92);
  ctx.lineTo(0, -height);
  ctx.lineTo(w * 0.04, -height * 0.92);
  ctx.quadraticCurveTo(w * 0.18, -height * 0.45, w / 2, 0);
  ctx.lineTo(w * 0.22, 0);
  ctx.arc(0, 0, w * 0.22, 0, Math.PI, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Observation decks
  ctx.fillStyle = "#475569";
  ctx.fillRect(-w * 0.32, -height * 0.26, w * 0.64, 10);
  ctx.fillRect(-w * 0.20, -height * 0.50, w * 0.40, 9);
  ctx.restore();
}

