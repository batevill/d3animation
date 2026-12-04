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
      const wingFlap = Math.sin(s.t * 14) * 0.55;

      // Tail feathers
      ctx.fillStyle = "#0284c7";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(-28, 6, 16, 8, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Round blue body
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 28, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cream belly
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.ellipse(4, 10, 17, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crest
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.ellipse(-2, -26, 6, 9, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Wing waving/flapping
      ctx.save();
      ctx.translate(-8, 2);
      ctx.rotate(-0.3 + wingFlap);
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath();
      ctx.ellipse(0, 4, 15, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Eyes & beak
      drawEyesAndCheeks(ctx, -6, 11, s.blink, 3);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(29, 0);
      ctx.lineTo(14, 5);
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
      const wingBuzz = Math.sin(s.t * 22) * 0.35;
      // Fluttering translucent wings
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 11, -18);
        ctx.rotate(dir * (0.45 + wingBuzz));
        ctx.fillStyle = "rgba(224, 242, 254, 0.9)";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -14, 11, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Chubby golden-striped body
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(0, 4, 26, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Stripes
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(-16, -6, 9, 20, 4);
      ctx.roundRect(-2, -9, 9, 26, 4);
      ctx.fill();

      // Antennae
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.8;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(10 + dir * 3, -15);
        ctx.quadraticCurveTo(14 + dir * 7, -30, 18 + dir * 8, -28);
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(18 + dir * 8, -28, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Friendly face on right side
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(14, -1, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(13, -2.5, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 107, 139, 0.65)";
      ctx.beginPath();
      ctx.ellipse(15, 7, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(16, 4, 5, 0.1 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    },
  },
];

function getSlotSelections(slot) {
  let prevCharSet = new Set();
  let selections = [];

  // Iterate sequentially up to slot so no animal immediately repeats from the prior 3s slot
  for (let s = 0; s <= slot; s++) {
    const count = 1 + (hashInt(s * 53 + 11) % 3); // 1, 2, or 3 animals at once
    const usedChars = new Set();
    const usedZones = new Set();
    const picks = [];

    for (let i = 0; i < count; i++) {
      // Filter characters that aren't already in this slot, weren't in the previous slot, and have a free safe zone
      let candidates = ANIMALS.map((a, idx) => ({ a, idx })).filter(
        ({ a, idx }) =>
          !usedChars.has(idx) &&
          !prevCharSet.has(idx) &&
          a.zones.some((z) => GRID_3X3[z]?.safe && !usedZones.has(z))
      );
      if (candidates.length === 0) {
        candidates = ANIMALS.map((a, idx) => ({ a, idx })).filter(
          ({ a, idx }) =>
            !usedChars.has(idx) &&
            a.zones.some((z) => GRID_3X3[z]?.safe && !usedZones.has(z))
        );
      }
      if (candidates.length === 0) break;

      const pick = candidates[hashInt(s * 131 + i * 37 + 91) % candidates.length];
      usedChars.add(pick.idx);

      const freeZones = pick.a.zones.filter((z) => GRID_3X3[z]?.safe && !usedZones.has(z));
      const zoneKey = freeZones[hashInt(s * 257 + i * 41 + 43) % freeZones.length];
      usedZones.add(zoneKey);

      const action = ACTIONS[hashInt(s * 73 + i * 29 + 19) % ACTIONS.length];
      picks.push({ animal: pick.a, zoneKey, action, slotIndex: i });
    }

    prevCharSet = usedChars;
    selections = picks;
  }

  return selections;
}

/**
 * Draws 1 to 3 cute animated animals per 3s slot inside distinct safe 3x3 zones.
 */
export function drawFeaturedAnimals(ctx, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const sc = Math.max(0.55, Math.min(1.15, Math.min(W, H) / 920));

  const slot = Math.max(0, Math.floor(t / SLOT_DURATION_SEC));
  const slotLocalT = t - slot * SLOT_DURATION_SEC;
  const selections = getSlotSelections(slot);

  for (const sel of selections) {
    const { animal, zoneKey, action, slotIndex } = sel;
    const zone = GRID_3X3[zoneKey];

    // Stagger each animal's entry slightly so 2-3 characters pop in dynamically
    const enterDelay = slotIndex * 0.16;
    const exitStart = 2.42 + slotIndex * 0.08;
    const activeT = Math.max(0, slotLocalT - enterDelay);

    const enterT = clamp01(activeT / 0.40);
    const enterEase = easeOutBack(enterT);
    const exitT = clamp01((slotLocalT - exitStart) / 0.42);
    const exitEase = exitT * exitT;

    const animT = t + slotIndex * 1.15;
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
      if (action === "spin" && activeT > 0.65 && activeT < 1.65) {
        const spinP = clamp01((activeT - 0.65) / 0.85);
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
        const spinP = clamp01((activeT - 0.65) / 0.85);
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

    const baseScale = sc * (animal.kind === "air" ? 1.0 : 1.15);
    const visScale = baseScale * (0.25 + 0.75 * enterEase) * (1 - 0.85 * exitEase);
    const alpha = clamp01(enterT * 2.2) * (1 - exitEase);
    if (visScale <= 0.02 || alpha <= 0.02) continue;

    const blink = ((slotLocalT + slotIndex * 0.5) % 1.7) > 1.56;

    if (animal.kind === "ground" && slotLocalT > enterDelay + 0.12 && slotLocalT < exitStart + 0.3) {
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

    animal.draw(ctx, { t: animT, localT: activeT, blink, leftArm, rightArm, action });
    ctx.restore();
  }
}

export const drawFeaturedAnimal = drawFeaturedAnimals;

