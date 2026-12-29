/**
 * Modular Preschool Animal Characters & 3x3 Safe-Zone Scheduler
 *
 * Adding a new character:
 *   Append { id, label, kind: "ground"|"air", zones: [...], draw(ctx, state) } to ANIMALS.
 *
 * 3x3 conceptual screen grid:
 *   tl (Yuqori chap)   | tc (Yuqori markaz) | tr (Yuqori o'ng)
 *   ml (O'rta chap)    | mc (Markaz)        | mr (O'rta o'ng)
 *   bl (Pastki chap)   | bc (Pastki markaz) | br (Pastki o'ng)
 *
 * tc & mc are marked safe:false so animals never cover the hero number, beads, or top number strip.
 */

import { getLogicalCanvasSize } from "../../../shared/canvasHelpers.js";

export const SLOT_DURATION_SEC = 3.0;

export const GRID_3X3 = {
  tl: { x: 0.15, y: 0.24, safe: true, kind: "air" },
  tc: { x: 0.50, y: 0.14, safe: false, kind: "air" }, // reserved for top accumulated numbers strip
  tr: { x: 0.84, y: 0.28, safe: true, kind: "air" },  // tucked safely below the sun
  ml: { x: 0.13, y: 0.49, safe: true, kind: "air" },  // sky margin left of hero number (flying animals)
  mc: { x: 0.50, y: 0.45, safe: false, kind: "both" }, // reserved for Hero Number + word + counting beads
  mr: { x: 0.87, y: 0.49, safe: true, kind: "air" },  // sky margin right of hero number (flying animals)
  bl: { x: 0.19, y: 0.89, safe: true, kind: "ground" }, // foreground meadow left
  bc: { x: 0.50, y: 0.90, safe: true, kind: "ground" }, // foreground meadow center
  br: { x: 0.81, y: 0.89, safe: true, kind: "ground" }, // foreground meadow right
};

const ACTIONS = ["wave", "jump", "spin", "dance"];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function hashInt(n) {
  let x = (n + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

// ---------- Shared Cute Vector Drawing Helpers ----------

function drawShadow(ctx, yOffset = 52, rx = 38) {
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
  ctx.beginPath();
  ctx.ellipse(0, yOffset, rx, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEyesAndCheeks(ctx, eyeY, eyeSpread, blink, cheekY = eyeY + 12) {
  // Rosy cheeks
  ctx.fillStyle = "rgba(255, 107, 139, 0.55)";
  ctx.beginPath();
  ctx.ellipse(-eyeSpread - 8, cheekY, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(eyeSpread + 8, cheekY, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const dir of [-1, 1]) {
    const ex = dir * eyeSpread;
    if (blink) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(ex, eyeY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 1.6, eyeY - 1.8, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSmile(ctx, x, y, w = 7) {
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x - w * 0.5, y, w * 0.55, 0.15 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y, w * 0.55, 0.1 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function drawArm(ctx, x, y, angle, len, radius, fillColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-radius, -4, radius * 2, len, radius);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFoot(ctx, x, y, rx, ry, fillColor) {
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// ---------- Modular Animal Characters Registry ----------

export const ANIMALS = [
  {
    id: "rabbit",
    label: "Quyoncha",
    kind: "ground",
    zones: ["bl", "bc", "br"],
    draw(ctx, s) {
      // Fluffy tail behind
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(32, 34, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Long bunny ears
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 16, -42);
        ctx.rotate(dir * (0.12 + Math.sin(s.t * 6 + dir) * 0.08));
        ctx.fillStyle = "#fff8f0";
        ctx.beginPath();
        ctx.ellipse(0, -24, 10, 27, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fda4af";
        ctx.beginPath();
        ctx.ellipse(0, -23, 5.2, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Arms
      drawArm(ctx, -28, 12, 0.35 + s.leftArm, 28, 8, "#fff8f0");
      drawArm(ctx, 28, 12, -0.35 - s.rightArm, 28, 8, "#fff8f0");

      // Body
      ctx.fillStyle = "#fff8f0";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 24, 28, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffe4e6";
      ctx.beginPath();
      ctx.ellipse(0, 27, 16, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      // Feet
      drawFoot(ctx, -14, 52, 12, 7.5, "#fff8f0");
      drawFoot(ctx, 14, 52, 12, 7.5, "#fff8f0");

      // Head
      ctx.fillStyle = "#fff8f0";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, -18, 32, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawEyesAndCheeks(ctx, -22, 14, s.blink, -11);
      // Pink nose
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.ellipse(0, -14, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, -11, 6);
    },
  },
  {
    id: "bear",
    label: "Ayiqcha",
    kind: "ground",
    zones: ["bl", "bc", "br"],
    draw(ctx, s) {
      // Round ears
      for (const dir of [-1, 1]) {
        ctx.fillStyle = "#b45309";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(dir * 26, -42, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(dir * 26, -42, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arms
      drawArm(ctx, -31, 10, 0.4 + s.leftArm, 30, 9.5, "#b45309");
      drawArm(ctx, 31, 10, -0.4 - s.rightArm, 30, 9.5, "#b45309");

      // Chubby body
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 24, 33, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.ellipse(0, 26, 20, 21, 0, 0, Math.PI * 2);
      ctx.fill();

      drawFoot(ctx, -16, 52, 13, 8.5, "#92400e");
      drawFoot(ctx, 16, 52, 13, 8.5, "#92400e");

      // Head
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, -18, 35, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream muzzle
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(0, -11, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyesAndCheeks(ctx, -23, 15, s.blink, -11);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.ellipse(0, -14, 5.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, -10, 6);
    },
  },
  {
    id: "chick",
    label: "Joʻjacha",
    kind: "ground",
    zones: ["bl", "bc", "br"],
    draw(ctx, s) {
      // Top feather tuft
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(-4, -49, 5, 10, -0.3, 0, Math.PI * 2);
      ctx.ellipse(4, -50, 5, 11, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Little orange webbed feet
      for (const dir of [-1, 1]) {
        ctx.fillStyle = "#f97316";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(dir * 13, 51, 11, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Flapping wings
      for (const dir of [-1, 1]) {
        const wingAngle = dir === 1 ? -0.35 - s.rightArm : 0.35 + s.leftArm;
        ctx.save();
        ctx.translate(dir * 31, 10);
        ctx.rotate(wingAngle);
        ctx.fillStyle = "#eab308";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 12, 10, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Fluffy round egg-like body + head
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 20, 31, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, -16, 29, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.ellipse(0, 23, 18, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyesAndCheeks(ctx, -20, 13, s.blink, -10);

      // Cute orange beak
      ctx.fillStyle = "#f97316";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -13);
      ctx.lineTo(8, -13);
      ctx.lineTo(0, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  },
  {
    id: "cat",
    label: "Mushukcha",
    kind: "ground",
    zones: ["bl", "bc", "br"],
    draw(ctx, s) {
      // Swaying curled cat tail
      ctx.save();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      const tailWag = Math.sin(s.t * 6) * 10;
      ctx.beginPath();
      ctx.moveTo(22, 36);
      ctx.quadraticCurveTo(52, 28 + tailWag, 44, 4 + tailWag * 0.5);
      ctx.stroke();
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();

      drawArm(ctx, -28, 12, 0.35 + s.leftArm, 28, 8, "#fdba74");
      drawArm(ctx, 28, 12, -0.35 - s.rightArm, 28, 8, "#fdba74");

      // Body
      ctx.fillStyle = "#fdba74";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 24, 27, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff7ed";
      ctx.beginPath();
      ctx.ellipse(0, 27, 15, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      drawFoot(ctx, -13, 52, 11, 7, "#fdba74");
      drawFoot(ctx, 13, 52, 11, 7, "#fdba74");

      // Pointy cat ears
      for (const dir of [-1, 1]) {
        ctx.fillStyle = "#fb923c";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(dir * 10, -38);
        ctx.lineTo(dir * 30, -56);
        ctx.lineTo(dir * 29, -24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fda4af";
        ctx.beginPath();
        ctx.moveTo(dir * 15, -37);
        ctx.lineTo(dir * 26, -49);
        ctx.lineTo(dir * 25, -30);
        ctx.closePath();
        ctx.fill();
      }

      // Head
      ctx.fillStyle = "#fdba74";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, -18, 32, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawEyesAndCheeks(ctx, -21, 14, s.blink, -11);

      // Whiskers
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 16, -13);
        ctx.lineTo(dir * 34, -16);
        ctx.moveTo(dir * 16, -9);
        ctx.lineTo(dir * 34, -8);
        ctx.stroke();
      }

      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(4, -14);
      ctx.lineTo(0, -10);
      ctx.closePath();
      ctx.fill();
      drawSmile(ctx, 0, -10, 6);
    },
  },
  {
    id: "dog",
    label: "Kuchukcha",
    kind: "ground",
    zones: ["bl", "bc", "br"],
    draw(ctx, s) {
      // Wagging tail
      ctx.save();
      ctx.translate(25, 32);
      ctx.rotate(Math.sin(s.t * 14) * 0.35);
      ctx.fillStyle = "#d97706";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(0, -6, 22, 11, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawArm(ctx, -29, 12, 0.35 + s.leftArm, 29, 8.5, "#f59e0b");
      drawArm(ctx, 29, 12, -0.35 - s.rightArm, 29, 8.5, "#f59e0b");

      // Body
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 24, 29, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(0, 26, 17, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute red collar + golden bell
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.quadraticCurveTo(0, 9, 18, 2);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawFoot(ctx, -14, 52, 12, 7.5, "#d97706");
      drawFoot(ctx, 14, 52, 12, 7.5, "#d97706");

      // Head
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, -18, 33, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Floppy brown ears
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 29, -25);
        ctx.rotate(dir * (0.28 + Math.sin(s.t * 6 + dir) * 0.08));
        ctx.fillStyle = "#92400e";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(0, 14, 10, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Muzzle + nose + cute tongue
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(0, -10, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyesAndCheeks(ctx, -23, 14, s.blink, -11);

      ctx.fillStyle = "#fb7185";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -4, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.ellipse(0, -14, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, -10, 6);
    },
  },
  {
    id: "squirrel",
    label: "Olmaxon",
    kind: "ground",
    zones: ["bl", "bc", "br"],
    draw(ctx, s) {
      // Big fluffy curled squirrel tail behind
      ctx.save();
      ctx.translate(22, 26);
      ctx.rotate(Math.sin(s.t * 5) * 0.08);
      ctx.fillStyle = "#ea580c";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(38, 14, 46, -48, 12, -52);
      ctx.bezierCurveTo(-4, -52, 4, -22, 10, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fdba74";
      ctx.beginPath();
      ctx.ellipse(22, -24, 8, 15, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawArm(ctx, -26, 12, 0.38 + s.leftArm, 26, 7.5, "#ea580c");
      drawArm(ctx, 26, 12, -0.38 - s.rightArm, 26, 7.5, "#ea580c");

      // Body
      ctx.fillStyle = "#ea580c";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 24, 25, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffedd5";
      ctx.beginPath();
      ctx.ellipse(0, 26, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      drawFoot(ctx, -13, 52, 12, 7, "#c2410c");
      drawFoot(ctx, 13, 52, 12, 7, "#c2410c");

      // Tufted ears
      for (const dir of [-1, 1]) {
        ctx.fillStyle = "#ea580c";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(dir * 19, -40, 8, 14, dir * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fed7aa";
        ctx.beginPath();
        ctx.ellipse(dir * 19, -39, 4, 8, dir * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head
      ctx.fillStyle = "#ea580c";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, -18, 29, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream cheeks
      ctx.fillStyle = "#ffedd5";
      ctx.beginPath();
      ctx.ellipse(0, -10, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyesAndCheeks(ctx, -22, 13, s.blink, -11);

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.ellipse(0, -14, 4.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, -10, 5.5);
    },
  },
  {
    id: "butterfly",
    label: "Kapalak",
    kind: "air",
    zones: ["tl", "tr", "ml", "mr"],
    draw(ctx, s) {
      const flap = 0.55 + 0.45 * Math.sin(s.t * 15);
      // Wings (left & right)
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir * flap, 1);

        // Upper wing
        ctx.fillStyle = "#ec4899";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(28, -14, 28, 22, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Lower wing
        ctx.fillStyle = "#a855f7";
        ctx.beginPath();
        ctx.ellipse(22, 16, 20, 17, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Wing bright spots
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(32, -16, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(23, 17, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Antennae
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 3, -24);
        ctx.quadraticCurveTo(dir * 12, -44, dir * 18, -42);
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(dir * 18, -42, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cute plump body & head
      ctx.fillStyle = "#fef08a";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(0, 8, 10, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(0, -16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawEyesAndCheeks(ctx, -18, 5, s.blink, -13);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -13, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    },
  },
  {
    id: "bird",
    label: "Qushcha",
    kind: "air",
    zones: ["tl", "tr", "ml", "mr"],
    draw(ctx, s) {
      const wingFlap = Math.sin(s.t * 15) * 0.48;

      // Tail feathers peeking behind/below
      ctx.fillStyle = "#1e40af";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.4;
      for (const ang of [-0.45, -0.15]) {
        ctx.save();
        ctx.translate(-18, 22);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(-8, 4, 13, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Symmetrical flapping wings on left & right sides (clear bird silhouette!)
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 23, 2);
        ctx.rotate(dir * (-0.35 + wingFlap));
        ctx.fillStyle = "#1d4ed8";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(dir * 12, 0, 17, 10, dir * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Light blue wing feather accent
        ctx.fillStyle = "#60a5fa";
        ctx.beginPath();
        ctx.ellipse(dir * 10, 1, 9, 4.5, dir * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Cute orange bird feet
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = "#ea580c";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(dir * 8, 27);
        ctx.lineTo(dir * 9, 36);
        ctx.moveTo(dir * 9, 36);
        ctx.lineTo(dir * 9 - 4, 39);
        ctx.moveTo(dir * 9, 36);
        ctx.lineTo(dir * 9 + 4, 39);
        ctx.stroke();
      }

      // Plump royal-blue body (contrasts cleanly against light blue sky!)
      ctx.fillStyle = "#2563eb";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 10, 24, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm creamy-yellow chest/belly
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.ellipse(0, 14, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Top head crest feathers
      ctx.fillStyle = "#1d4ed8";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(-4, -36, 4.5, 9, -0.35, 0, Math.PI * 2);
      ctx.ellipse(3, -37, 4.5, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Distinct rounded songbird head
      ctx.fillStyle = "#2563eb";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, -14, 23, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big expressive white eyes with dark pupils + rosy cheeks
      ctx.fillStyle = "rgba(255, 107, 139, 0.72)";
      ctx.beginPath();
      ctx.ellipse(-14, -7, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(14, -7, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const dir of [-1, 1]) {
        const ex = dir * 10;
        const ey = -16;
        if (s.blink) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(ex, ey + 2, 4.5, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex, ey, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex - 1.3, ey - 1.4, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bright orange diamond/triangle songbird beak centered cleanly
      ctx.fillStyle = "#f97316";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-7, -10);
      ctx.lineTo(7, -10);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  },
  {
    id: "bee",
    label: "Asalari",
    kind: "air",
    zones: ["tl", "tr", "ml", "mr"],
    draw(ctx, s) {
      const wingBuzz = Math.sin(s.t * 28) * 0.36;

      ctx.save();
      ctx.rotate(-0.08);

      // 1. Far translucent wing pair (behind thorax)
      ctx.save();
      ctx.translate(-2, -11);
      ctx.rotate(-0.85 + wingBuzz * 0.8);
      ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-12, -8, 18, 8.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 2. Cute tucked insect legs under thorax/abdomen
      ctx.strokeStyle = "#292524";
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [lx, dx] of [[-4, -5], [4, -2], [11, 2]]) {
        ctx.beginPath();
        ctx.moveTo(lx, 13);
        ctx.lineTo(lx + dx, 20);
        ctx.lineTo(lx + dx - 3, 24);
        ctx.stroke();
      }

      // 3. Tiny sharp stinger at tail tip
      ctx.fillStyle = "#1c1917";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-32, 2);
      ctx.lineTo(-42, 5);
      ctx.lineTo(-32, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 4. Plump golden honeybee abdomen with curved wrapped stripes (clipped cleanly)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-12, 4, 23, 16.5, 0.08, 0, Math.PI * 2);
      ctx.clip();

      const bodyGrad = ctx.createLinearGradient(-12, -13, -12, 21);
      bodyGrad.addColorStop(0, "#fde047");
      bodyGrad.addColorStop(0.55, "#f59e0b");
      bodyGrad.addColorStop(1, "#d97706");
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(-38, -16, 52, 42);

      // Curved honeybee bands following abdomen contour
      ctx.fillStyle = "#1c1917";
      for (const bx of [-27, -15, -3]) {
        ctx.beginPath();
        ctx.ellipse(bx, 4, 4.4, 20, 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle dorsal sheen
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.beginPath();
      ctx.ellipse(-13, -5, 16, 4.5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp abdomen outline
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(-12, 4, 23, 16.5, 0.08, 0, Math.PI * 2);
      ctx.stroke();

      // 5. Fuzzy dark-brown thorax collar (classic honeybee middle segment)
      ctx.fillStyle = "#573014";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(8, 2, 12.5, 14.5, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm golden fur accent on thorax top
      ctx.fillStyle = "#b45309";
      ctx.beginPath();
      ctx.ellipse(7, -3, 8.5, 7, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 6. Near translucent forewing & hindwing with delicate veins (front layer above thorax)
      ctx.save();
      ctx.translate(4, -9);
      ctx.rotate(-0.42 + wingBuzz);

      // Hindwing
      ctx.fillStyle = "rgba(224, 242, 254, 0.80)";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(-14, -3, 13, 6.5, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Forewing
      ctx.fillStyle = "rgba(240, 249, 255, 0.88)";
      ctx.beginPath();
      ctx.ellipse(-12, -13, 22, 9.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Delicate wing veins
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -10);
      ctx.quadraticCurveTo(-11, -15, -26, -15);
      ctx.moveTo(0, -9);
      ctx.quadraticCurveTo(-12, -11, -24, -8);
      ctx.stroke();
      ctx.restore();

      // 7. Distinct 3/4 bee head + segmented antennae + large expressive eyes
      // Antennae (segmented elbow shape like real honeybee)
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [ax, bendX, tipX] of [[19, 21, 27], [25, 29, 36]]) {
        ctx.beginPath();
        ctx.moveTo(ax, -11);
        ctx.lineTo(bendX, -23);
        ctx.lineTo(tipX, -25);
        ctx.stroke();
        ctx.fillStyle = "#451a03";
        ctx.beginPath();
        ctx.arc(tipX, -25, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head base
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(21, 0, 13.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dark brown honeybee forehead cap
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(21, 0, 13.5, 13, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.ellipse(16, -9, 14, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(21, 0, 13.5, 13, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Expressive 3/4 eyes (big glossy honeybee eyes with white sparkle)
      for (const [ex, ey, er] of [[18.5, -2.5, 4.2], [28, -2.5, 3.7]]) {
        if (s.blink) {
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(ex, ey + 1, er * 0.8, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.ellipse(ex, ey, er * 0.85, er * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex - 1, ey - 1.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rosy cheek & happy smile
      ctx.fillStyle = "rgba(255, 107, 139, 0.68)";
      ctx.beginPath();
      ctx.ellipse(16.5, 5, 4.2, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(24, 4.5, 4.2, 0.1 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    },
  },
];

const STAGGER_STEP_SEC = 1.5;

function getSpawnAtSlot(spawnSlot) {
  const recentChars = [];
  const recentZones = [];
  let result = null;

  // Each spawnSlot s enters at t = s * 1.5s and stays on screen for 3.0s:
  // s=0: [0.0..3.0], s=1: [1.5..4.5], s=2: [3.0..6.0], s=3: [4.5..7.5]...
  for (let s = 0; s <= spawnSlot; s++) {
    let candidates = ANIMALS.map((a, idx) => ({ a, idx })).filter(
      ({ a, idx }) =>
        !recentChars.includes(idx) &&
        a.zones.some((z) => GRID_3X3[z]?.safe && !recentZones.includes(z))
    );
    if (candidates.length === 0) {
      candidates = ANIMALS.map((a, idx) => ({ a, idx })).filter(
        ({ a, idx }) =>
          idx !== recentChars[recentChars.length - 1] &&
          a.zones.some((z) => GRID_3X3[z]?.safe && z !== recentZones[recentZones.length - 1])
      );
    }

    const pick = candidates[hashInt(s * 131 + 91) % candidates.length];
    recentChars.push(pick.idx);
    if (recentChars.length > 3) recentChars.shift();

    const freeZones = pick.a.zones.filter((z) => GRID_3X3[z]?.safe && !recentZones.includes(z));
    const zonePool = freeZones.length > 0 ? freeZones : pick.a.zones.filter((z) => GRID_3X3[z]?.safe);
    const zoneKey = zonePool[hashInt(s * 257 + 43) % zonePool.length];
    recentZones.push(zoneKey);
    if (recentZones.length > 2) recentZones.shift();

    const action = ACTIONS[hashInt(s * 73 + 19) % ACTIONS.length];
    result = { animal: pick.a, zoneKey, action, spawnSlot: s };
  }

  return result;
}

/**
 * Staggered continuous dual-animal pipeline:
 * - Slot 0 appears at t=0.0s, stays 3.0s ([0.0..3.0])
 * - Slot 1 appears 1.5s later ([1.5..4.5]), Slot 2 at 3.0s ([3.0..6.0]), etc.
 * - After t=1.5s, 2 distinct animals in distinct safe 3x3 zones are continuously on screen!
 */
export function drawFeaturedAnimals(ctx, t) {
  const { W, H } = getLogicalCanvasSize(ctx);
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));

  const latestSlot = Math.max(0, Math.floor(t / STAGGER_STEP_SEC));
  const firstActiveSlot = Math.max(0, latestSlot - 1);

  for (let s = firstActiveSlot; s <= latestSlot; s++) {
    const startSec = s * STAGGER_STEP_SEC;
    const localT = t - startSec;
    if (localT < 0 || localT >= SLOT_DURATION_SEC) continue;

    const { animal, zoneKey, action } = getSpawnAtSlot(s);
    const zone = GRID_3X3[zoneKey];

    const enterT = clamp01(localT / 0.42);
    const enterEase = easeOutBack(enterT);
    const exitT = clamp01((localT - 2.55) / 0.45);
    const exitEase = exitT * exitT;

    const animT = t + s * 1.37;
    const baseX = W * zone.x;
    const baseY = H * zone.y;

    let offsetX = 0;
    let offsetY = (1 - enterEase) * (animal.kind === "air" ? -60 : 85) * sc + exitEase * (animal.kind === "air" ? -80 : 85) * sc;
    let scaleX = 1;
    let scaleY = 1;
    let rot = 0;
    let leftArm = 0;
    let rightArm = 0;

    if (animal.kind === "air") {
      offsetX += Math.sin(animT * 2.6) * 26 * sc;
      offsetY += Math.cos(animT * 3.8) * 16 * sc;
      if (action === "spin" && localT > 0.75 && localT < 1.75) {
        const spinP = clamp01((localT - 0.75) / 0.85);
        scaleX *= Math.cos(spinP * Math.PI * 2);
        offsetY -= Math.sin(spinP * Math.PI) * 18 * sc;
      } else if (action === "jump") {
        offsetY -= Math.abs(Math.sin(animT * 5)) * 22 * sc;
      } else {
        rot = Math.sin(animT * 4) * 0.12;
      }
    } else {
      if (action === "wave") {
        rightArm = 1.65 + Math.sin(animT * 13) * 0.55;
        leftArm = Math.sin(animT * 6) * 0.15;
        rot = Math.sin(animT * 5) * 0.07;
        offsetY -= Math.abs(Math.sin(animT * 5)) * 6 * sc;
      } else if (action === "jump") {
        const hop = Math.abs(Math.sin(animT * 6));
        offsetY -= hop * 34 * sc;
        scaleX = 1 + (0.4 - hop) * 0.13;
        scaleY = 1 - (0.4 - hop) * 0.13;
        leftArm = hop * 0.7;
        rightArm = hop * 0.7;
      } else if (action === "spin") {
        const spinP = clamp01((localT - 0.75) / 0.85);
        scaleX *= Math.cos(spinP * Math.PI * 2);
        leftArm = 0.9;
        rightArm = 0.9;
        offsetY -= Math.sin(spinP * Math.PI) * 28 * sc;
      } else {
        rot = Math.sin(animT * 8) * 0.15;
        offsetY -= Math.abs(Math.cos(animT * 8)) * 11 * sc;
        leftArm = 0.6 + Math.sin(animT * 8) * 0.5;
        rightArm = 0.6 - Math.sin(animT * 8) * 0.5;
      }
    }

    const baseScale = sc * (animal.kind === "air" ? 1.12 : 1.15);
    const visScale = baseScale * (0.25 + 0.75 * enterEase) * (1 - 0.85 * exitEase);
    const alpha = clamp01(enterT * 2.2) * (1 - exitEase);
    if (visScale <= 0.02 || alpha <= 0.02) continue;

    const blink = ((localT + s * 0.5) % 1.7) > 1.56;

    if (animal.kind === "ground" && localT > 0.12 && localT < 2.85) {
      ctx.save();
      ctx.translate(baseX + offsetX, baseY + 54 * baseScale);
      ctx.scale(baseScale * (1 - exitEase), baseScale * (1 - exitEase));
      drawShadow(ctx, 0, 34);
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(baseX + offsetX, baseY + offsetY);
    ctx.rotate(rot);
    ctx.scale(visScale * scaleX, visScale * scaleY);

    animal.draw(ctx, { t: animT, localT, blink, leftArm, rightArm, action });
    ctx.restore();
  }
}

export const drawFeaturedAnimal = drawFeaturedAnimals;

