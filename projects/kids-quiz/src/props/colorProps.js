/**
 * AI-free deterministic Canvas 2D Vector Props for Kids Color Quiz.
 * Every prop draws inside logical coordinates [-160..160, -160..160]
 * and supports 3 modes:
 *   - "outline": clean coloring-book sketch before reveal
 *   - "outline_fill": rising paint-wave fill inside clipped silhouette (progress 0..1)
 *   - "revealed": full vivid color + glossy highlights + blinking cute eyes
 */

const OUTLINE_COLOR = "#0f172a";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function drawCuteEyes(ctx, y, spread, blink = false, r = 7.5, eyeColor = "#0f172a") {
  for (const dir of [-1, 1]) {
    const ex = dir * spread;
    if (blink) {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(ex, y + 2, r * 0.9, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(ex, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCheeks(ctx, y, spread, isColored, color = "rgba(255, 107, 139, 0.55)") {
  ctx.fillStyle = isColored ? color : "rgba(148, 163, 184, 0.25)";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * spread, y, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCuteSmile(ctx, x, y, r = 11, stroke = "#0f172a") {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();
}

function drawGloss(ctx, x, y, rx, ry, rot = -0.5, alpha = 0.38) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Prop painters accept (ctx, pal, isColored, state) where:
 *   pal = { fill, shade, stroke, bgTint }
 *   isColored = true for full-color pass, false for coloring-book sketch pass
 *   state = { t, blink, progress }
 */
const PROP_PAINTERS = {
  apple(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const shadeCol = isColored ? pal.shade : "#e2e8f0";
    const leafCol = isColored ? "#22c55e" : "#e2e8f0";
    const stemCol = isColored ? "#78350f" : "#cbd5e1";

    // Stem
    ctx.fillStyle = stemCol;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.roundRect(-8, -135, 16, 44, 7);
    ctx.fill();
    ctx.stroke();

    // Leaf
    ctx.save();
    ctx.translate(10, -112);
    ctx.rotate(-0.35 + Math.sin(s.t * 3) * 0.06);
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(36, -34, 62, -6);
    ctx.quadraticCurveTo(34, 24, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Apple body
    const traceApple = () => {
      ctx.beginPath();
      ctx.moveTo(0, -82);
      ctx.bezierCurveTo(64, -108, 128, -56, 118, 22);
      ctx.bezierCurveTo(110, 96, 54, 134, 16, 124);
      ctx.quadraticCurveTo(0, 118, -16, 124);
      ctx.bezierCurveTo(-54, 134, -110, 96, -118, 22);
      ctx.bezierCurveTo(-128, -56, -64, -108, 0, -82);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    traceApple();
    ctx.fill();

    // Bottom subtle shading
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeCol;
    ctx.globalAlpha = isColored ? 0.36 : 0.4;
    ctx.beginPath();
    ctx.ellipse(42, 84, 110, 72, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    traceApple();
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.stroke();

    if (isColored) drawGloss(ctx, -64, -36, 16, 36, 0.38, 0.42);
    drawCuteEyes(ctx, 2, 34, s.blink, 8);
    drawCheeks(ctx, 22, 54, isColored);
    drawCuteSmile(ctx, 0, 18, 13);
  },

  strawberry(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const leafCol = isColored ? "#22c55e" : "#e2e8f0";
    const seedCol = isColored ? "#fde047" : "#cbd5e1";

    // Body
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, -86);
    ctx.bezierCurveTo(96, -90, 122, -16, 90, 56);
    ctx.bezierCurveTo(64, 114, 22, 134, 0, 134);
    ctx.bezierCurveTo(-22, 134, -64, 114, -90, 56);
    ctx.bezierCurveTo(-122, -16, -96, -90, 0, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Seeds
    const seeds = [[-54, -22], [54, -22], [-66, 26], [66, 26], [-38, 72], [38, 72], [0, 96]];
    ctx.fillStyle = seedCol;
    for (const [sx, sy] of seeds) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Green crown leaves
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-64, -76);
    ctx.quadraticCurveTo(-36, -118, -14, -84);
    ctx.quadraticCurveTo(0, -130, 14, -84);
    ctx.quadraticCurveTo(36, -118, 64, -76);
    ctx.quadraticCurveTo(32, -52, 0, -64);
    ctx.quadraticCurveTo(-32, -52, -64, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -56, -34, 12, 26, 0.32, 0.35);
    drawCuteEyes(ctx, 10, 28, s.blink, 7.5);
    drawCheeks(ctx, 28, 46, isColored);
    drawCuteSmile(ctx, 0, 24, 11);
  },

  car(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const winCol = isColored ? "#bae6fd" : "#e2e8f0";
    const wheelCol = isColored ? "#1e293b" : "#cbd5e1";
    const hubCol = isColored ? "#f8fafc" : "#f1f5f9";
    const lampCol = isColored ? "#fde047" : "#e2e8f0";
    const bounce = Math.sin(s.t * 8) * 3;

    ctx.save();
    ctx.translate(0, bounce);
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Cabin + Chassis
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-132, 48);
    ctx.lineTo(-132, 2);
    ctx.quadraticCurveTo(-132, -18, -104, -22);
    ctx.lineTo(-68, -76);
    ctx.quadraticCurveTo(-56, -92, -32, -92);
    ctx.lineTo(42, -92);
    ctx.quadraticCurveTo(68, -92, 82, -68);
    ctx.lineTo(104, -22);
    ctx.quadraticCurveTo(136, -16, 136, 12);
    ctx.lineTo(136, 48);
    ctx.quadraticCurveTo(136, 66, 118, 66);
    ctx.lineTo(-116, 66);
    ctx.quadraticCurveTo(-132, 66, -132, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Windows
    ctx.fillStyle = winCol;
    ctx.beginPath();
    ctx.roundRect(-58, -74, 52, 46, 10);
    ctx.roundRect(6, -74, 56, 46, 10);
    ctx.fill();
    ctx.stroke();

    // Headlight
    ctx.fillStyle = lampCol;
    ctx.beginPath();
    ctx.ellipse(120, 18, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -60, 4, 42, 8, 0, 0.28);
    drawCuteEyes(ctx, 18, 32, s.blink, 6.5);
    drawCuteSmile(ctx, 0, 32, 10);

    // Wheels with rotating hub spokes
    for (const wx of [-74, 74]) {
      ctx.fillStyle = wheelCol;
      ctx.beginPath();
      ctx.arc(wx, 68, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hubCol;
      ctx.beginPath();
      ctx.arc(wx, 68, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(wx, 68);
      ctx.rotate(s.t * 4.5);
      ctx.fillStyle = OUTLINE_COLOR;
      ctx.beginPath();
      ctx.arc(0, -7, 2.5, 0, Math.PI * 2);
      ctx.arc(0, 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },

  sun(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const rayCol = isColored ? pal.shade : "#e2e8f0";
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    // Warm radial glow behind sun rays
    if (isColored) {
      const aura = ctx.createRadialGradient(0, 0, 75, 0, 0, 148);
      aura.addColorStop(0, "rgba(250, 204, 21, 0.36)");
      aura.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 148, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating sun rays
    ctx.save();
    ctx.rotate(s.t * 0.45);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const a = (i * Math.PI * 2) / rays;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = rayCol;
      ctx.beginPath();
      ctx.moveTo(-16, -96);
      ctx.lineTo(0, -146);
      ctx.lineTo(16, -96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Sun core
    ctx.fillStyle = bodyCol;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -34, -36, 22, 12, -0.6, 0.45);
    drawCuteEyes(ctx, -10, 28, s.blink, 8);
    drawCheeks(ctx, 12, 46, isColored);
    drawCuteSmile(ctx, 0, 10, 15);
  },

  banana(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const shadeCol = isColored ? pal.shade : "#e2e8f0";
    const tipCol = isColored ? "#78350f" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Curved crescent banana
    const traceBanana = () => {
      ctx.beginPath();
      ctx.moveTo(-98, -68);
      ctx.bezierCurveTo(-116, 48, -28, 124, 98, 92);
      ctx.bezierCurveTo(122, 86, 128, 56, 108, 42);
      ctx.bezierCurveTo(22, 46, -34, -4, -46, -86);
      ctx.quadraticCurveTo(-52, -124, -76, -124);
      ctx.quadraticCurveTo(-96, -124, -98, -68);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    traceBanana();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeCol;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(10, 86, 130, 44, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    traceBanana();
    ctx.stroke();

    // Top stem tip
    ctx.fillStyle = tipCol;
    ctx.beginPath();
    ctx.roundRect(-84, -134, 24, 22, 6);
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -56, -24, 10, 34, -0.45, 0.42);
    drawCuteEyes(ctx, 16, 20, s.blink, 6.5);
    drawCheeks(ctx, 32, 36, isColored);
    drawCuteSmile(ctx, 0, 28, 10);
  },

  duck(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const wingCol = isColored ? pal.shade : "#e2e8f0";
    const beakCol = isColored ? "#f97316" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Body
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(-6, 46, 98, 66, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tail tip
    ctx.beginPath();
    ctx.moveTo(-88, 22);
    ctx.quadraticCurveTo(-134, -14, -104, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.arc(38, -46, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tuft
    ctx.beginPath();
    ctx.ellipse(26, -106, 12, 20, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wing
    ctx.save();
    ctx.translate(-12, 42);
    ctx.rotate(Math.sin(s.t * 6) * 0.14);
    ctx.fillStyle = wingCol;
    ctx.beginPath();
    ctx.ellipse(0, 12, 46, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Beak
    ctx.fillStyle = beakCol;
    ctx.beginPath();
    ctx.ellipse(98, -36, 28, 15, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye & cheek
    ctx.fillStyle = OUTLINE_COLOR;
    if (s.blink) {
      ctx.beginPath();
      ctx.arc(52, -58, 7, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(52, -58, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(49, -61, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isColored ? "rgba(255, 107, 139, 0.55)" : "rgba(148, 163, 184, 0.25)";
    ctx.beginPath();
    ctx.ellipse(32, -36, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  whale(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const finCol = isColored ? pal.shade : "#e2e8f0";
    const bellyCol = isColored ? "#e0f2fe" : "#e2e8f0";
    const spoutCol = isColored ? "#7dd3fc" : "#e2e8f0";
    const grooveCol = isColored ? "#93c5fd" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Natural curved blowhole water fountain plumes & splash drops
    const sprayRise = Math.sin(s.t * 4) * 3;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = spoutCol;
      ctx.strokeStyle = isColored ? "#0284c7" : OUTLINE_COLOR;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-40, -54);
      ctx.quadraticCurveTo(-40 + dir * 8, -96 + sprayRise, -40 + dir * 32, -104 + sprayRise);
      ctx.arc(-40 + dir * 34, -96 + sprayRise, 9, -Math.PI * 0.45, Math.PI * 0.55, dir < 0);
      ctx.quadraticCurveTo(-40 + dir * 12, -88 + sprayRise, -40 + dir * 4, -54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Animated rising water droplets
      const dropPhase = (s.t * 1.8 + (dir > 0 ? 0.35 : 0)) % 1;
      const dropY = -108 - dropPhase * 22;
      ctx.fillStyle = isColored ? "#bae6fd" : "#e2e8f0";
      ctx.beginPath();
      ctx.arc(-40 + dir * (44 + dropPhase * 10), dropY, 4.5 * (1 - dropPhase * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Back pectoral fin hint & sleek twin-lobe crescent tail fluke (zero self-crossing)
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(86, -8);
    ctx.bezierCurveTo(106, -34, 126, -62, 144, -56);
    ctx.bezierCurveTo(148, -40, 134, -18, 118, -1);
    ctx.bezierCurveTo(136, 12, 148, 30, 142, 46);
    ctx.bezierCurveTo(122, 50, 102, 24, 86, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plump rounded whale body tapering cleanly to tail peduncle
    const traceWhaleBody = () => {
      ctx.beginPath();
      ctx.moveTo(-116, 16);
      ctx.bezierCurveTo(-116, -48, -54, -64, 4, -50);
      ctx.bezierCurveTo(44, -40, 72, -16, 92, -10);
      ctx.lineTo(92, 12);
      ctx.bezierCurveTo(64, 24, 38, 78, -28, 78);
      ctx.bezierCurveTo(-84, 78, -116, 52, -116, 16);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    traceWhaleBody();
    ctx.fill();

    // Pale belly + subtle whale ventral grooves clipped cleanly inside body
    ctx.save();
    traceWhaleBody();
    ctx.clip();
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.moveTo(-122, 26);
    ctx.quadraticCurveTo(-48, 32, 46, 52);
    ctx.lineTo(80, 96);
    ctx.lineTo(-124, 96);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = grooveCol;
    ctx.lineWidth = 3;
    for (const [gx1, gy1, gx2, gy2] of [
      [-94, 42, -12, 52],
      [-86, 56, -6, 65],
      [-74, 68, 4, 74],
    ]) {
      ctx.beginPath();
      ctx.moveTo(gx1, gy1);
      ctx.quadraticCurveTo((gx1 + gx2) * 0.5, gy1 + 7, gx2, gy2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    traceWhaleBody();
    ctx.stroke();

    // Small blowhole dimple
    ctx.fillStyle = finCol;
    ctx.beginPath();
    ctx.ellipse(-40, -52, 8, 3.2, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Cute side pectoral flipper
    ctx.fillStyle = finCol;
    ctx.beginPath();
    ctx.moveTo(10, 32);
    ctx.bezierCurveTo(38, 36, 46, 68, 24, 84);
    ctx.bezierCurveTo(4, 82, -2, 54, 10, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -72, -24, 24, 11, -0.45, 0.36);

    // Aligned face centered on friendly forehead
    ctx.save();
    ctx.translate(-52, 0);
    drawCuteEyes(ctx, 0, 22, s.blink, 7.5);
    drawCheeks(ctx, 18, 36, isColored);
    drawCuteSmile(ctx, 0, 14, 13);
    ctx.restore();
  },

  sky_cloud(ctx, pal, isColored, s) {
    const skyCol = isColored ? pal.fill : "#f8fafc";
    const cloudCol = isColored ? "#ffffff" : "#e2e8f0";
    const sunCol = isColored ? "#fde047" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Rounded sky badge frame so "Blue Sky" unmistakably fills blue
    ctx.fillStyle = skyCol;
    ctx.beginPath();
    ctx.arc(0, 0, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little peeking sun
    ctx.fillStyle = sunCol;
    ctx.beginPath();
    ctx.arc(58, -54, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy cloud across center
    const bob = Math.sin(s.t * 2.5) * 4;
    ctx.save();
    ctx.translate(-8, 12 + bob);
    ctx.fillStyle = cloudCol;
    const cloudPuffs = [[0, -14, 40], [-44, 6, 32], [46, 6, 34]];
    for (const [cx, cy, cr] of cloudPuffs) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(-72, 2, 150, 38, 19);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    for (const [cx, cy, cr] of cloudPuffs) {
      ctx.moveTo(cx + cr, cy);
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    }
    ctx.roundRect(-70, 4, 146, 34, 17);
    ctx.fill();
    ctx.restore();

    drawCuteEyes(ctx, 18 + bob, 22, s.blink, 6.5);
    drawCuteSmile(ctx, -8, 28 + bob, 9);
  },

  butterfly(ctx, pal, isColored, s) {
    const wingCol = isColored ? pal.fill : "#f8fafc";
    const spotCol = isColored ? pal.bgTint : "#e2e8f0";
    const bodyCol = isColored ? "#1e293b" : "#cbd5e1";
    const flap = 0.85 + Math.sin(s.t * 9) * 0.15;

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir * flap, 1);

      // Upper wing
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.bezierCurveTo(96, -118, 148, -42, 98, 18);
      ctx.quadraticCurveTo(52, 26, 8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower wing
      ctx.beginPath();
      ctx.moveTo(8, 14);
      ctx.bezierCurveTo(94, 18, 108, 108, 42, 102);
      ctx.quadraticCurveTo(16, 78, 8, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wing dots
      ctx.fillStyle = spotCol;
      for (const [wx, wy, wr] of [[74, -36, 20], [54, 58, 14]]) {
        ctx.beginPath();
        ctx.arc(wx, wy, wr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Antenna
      ctx.beginPath();
      ctx.moveTo(4, -54);
      ctx.quadraticCurveTo(24, -102, 42, -96);
      ctx.stroke();

      ctx.restore();
    }

    // Center body & head
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(0, 22, 16, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isColored ? pal.shade : "#f8fafc";
    ctx.beginPath();
    ctx.arc(0, -44, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCuteEyes(ctx, -48, 9, s.blink, 4.5);
  },

  tree(ctx, pal, isColored, s) {
    const leafCol = isColored ? pal.fill : "#f8fafc";
    const hiCol = isColored ? pal.shade : "#e2e8f0";
    const trunkCol = isColored ? "#92400e" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Sturdy trunk with gentle root flare
    ctx.fillStyle = trunkCol;
    ctx.beginPath();
    ctx.moveTo(-22, 36);
    ctx.lineTo(22, 36);
    ctx.quadraticCurveTo(24, 98, 34, 128);
    ctx.quadraticCurveTo(0, 134, -34, 128);
    ctx.quadraticCurveTo(-24, 98, -22, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isColored) {
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-6, 62);
      ctx.lineTo(-6, 108);
      ctx.moveTo(8, 76);
      ctx.lineTo(10, 114);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 5.5;
    }

    // Unified scalloped leafy canopy perimeter (zero internal Venn seams)
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-58, 46);
    ctx.bezierCurveTo(-110, 48, -124, -10, -86, -34);
    ctx.bezierCurveTo(-96, -86, -42, -124, 0, -118);
    ctx.bezierCurveTo(42, -124, 96, -86, 86, -34);
    ctx.bezierCurveTo(124, -10, 110, 48, 58, 46);
    ctx.bezierCurveTo(32, 62, -32, 62, -58, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isColored) {
      ctx.fillStyle = hiCol;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(38, -28, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawGloss(ctx, -40, -76, 24, 11, -0.45, 0.32);
    }

    drawCuteEyes(ctx, -26, 24, s.blink, 7);
    drawCheeks(ctx, -10, 42, isColored);
    drawCuteSmile(ctx, 0, -12, 12);
  },

  frog(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const bellyCol = isColored ? "#dcfce7" : "#e2e8f0";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Lily pad base under frog
    if (isColored) {
      ctx.fillStyle = "#86efac";
      ctx.beginPath();
      ctx.ellipse(0, 96, 114, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Back legs
    ctx.fillStyle = bodyCol;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 78, 72, 34, 24, dir * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Main body
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(0, 26, 86, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly
    ctx.fillStyle = bellyCol;
    ctx.beginPath();
    ctx.ellipse(0, 44, 56, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Popping frog eyes at top
    for (const dir of [-1, 1]) {
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.arc(dir * 44, -56, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(dir * 44, -56, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawCuteEyes(ctx, -56, 44, s.blink, 9);
    drawCheeks(ctx, -12, 58, isColored);
    drawCuteSmile(ctx, 0, -24, 34);
  },

  leaf(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const veinCol = isColored ? pal.stroke : "#cbd5e1";

    ctx.save();
    ctx.rotate(Math.sin(s.t * 2.5) * 0.06);
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(0, -126);
    ctx.bezierCurveTo(108, -76, 118, 42, 0, 96);
    ctx.bezierCurveTo(-118, 42, -108, -76, 0, -126);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Stem & central vein (positioned below cute face)
    ctx.strokeStyle = veinCol;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, 34);
    ctx.lineTo(0, 134);
    ctx.moveTo(0, -52);
    ctx.lineTo(36, -74);
    ctx.moveTo(0, -52);
    ctx.lineTo(-36, -74);
    ctx.moveTo(0, 42);
    ctx.lineTo(44, 16);
    ctx.moveTo(0, 42);
    ctx.lineTo(-44, 16);
    ctx.stroke();

    if (isColored) drawGloss(ctx, -40, -44, 14, 30, 0.35, 0.32);
    drawCuteEyes(ctx, -12, 26, s.blink, 7);
    drawCheeks(ctx, 8, 44, isColored);
    drawCuteSmile(ctx, 0, 6, 11);
    ctx.restore();
  },

  orange_fruit(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const leafCol = isColored ? "#22c55e" : "#e2e8f0";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Leaf
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.ellipse(26, -112, 34, 16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Round orange
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.arc(0, 8, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -46, -42, 22, 12, -0.6, 0.42);
    drawCuteEyes(ctx, -4, 32, s.blink, 8);
    drawCheeks(ctx, 18, 52, isColored);
    drawCuteSmile(ctx, 0, 14, 14);
  },

  carrot(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const leafCol = isColored ? "#22c55e" : "#e2e8f0";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Top leafy tuft
    ctx.fillStyle = leafCol;
    for (const ang of [-0.4, 0, 0.4]) {
      ctx.save();
      ctx.translate(0, -76);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -34, 14, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Carrot cone body
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-64, -64);
    ctx.quadraticCurveTo(0, -96, 64, -64);
    ctx.bezierCurveTo(64, 12, 24, 128, 0, 136);
    ctx.bezierCurveTo(-24, 128, -64, 12, -64, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle carrot grooves placed cleanly below the face
    ctx.save();
    ctx.strokeStyle = isColored ? "#c2410c" : "#cbd5e1";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-36, 36);
    ctx.lineTo(-8, 36);
    ctx.moveTo(8, 72);
    ctx.lineTo(30, 72);
    ctx.stroke();
    ctx.restore();

    if (isColored) drawGloss(ctx, -34, -22, 9, 24, 0.14, 0.35);
    drawCuteEyes(ctx, -30, 22, s.blink, 7);
    drawCheeks(ctx, -12, 38, isColored);
    drawCuteSmile(ctx, 0, -16, 11);
  },

  pumpkin(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const shadeCol = isColored ? pal.shade : "#e2e8f0";
    const stemCol = isColored ? "#16a34a" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Stem
    ctx.fillStyle = stemCol;
    ctx.beginPath();
    ctx.roundRect(-14, -124, 28, 54, 10);
    ctx.fill();
    ctx.stroke();

    // Side ribs
    ctx.fillStyle = shadeCol;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 54, 12, 64, 92, dir * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Center rib
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(0, 12, 54, 98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -22, -40, 12, 28, 0.15, 0.35);
    drawCuteEyes(ctx, -4, 30, s.blink, 7.5);
    drawCheeks(ctx, 18, 50, isColored);
    drawCuteSmile(ctx, 0, 12, 13);
  },

  grapes(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const leafCol = isColored ? "#22c55e" : "#e2e8f0";
    const stemCol = isColored ? "#78350f" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    // Stem + Leaf
    ctx.fillStyle = stemCol;
    ctx.beginPath();
    ctx.roundRect(-8, -134, 16, 48, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.ellipse(32, -108, 34, 16, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const coords = [
      [-48, -56], [0, -56], [48, -56],
      [-58, -12], [-18, -12], [18, -12], [58, -12],
      [-38, 34], [0, 34], [38, 34],
      [-20, 78], [20, 78],
      [0, 114],
    ];
    ctx.fillStyle = bodyCol;
    for (const [gx, gy] of coords) {
      ctx.beginPath();
      ctx.arc(gx, gy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (isColored) drawGloss(ctx, gx - 9, gy - 9, 7, 5, -0.5, 0.45);
    }

    drawCuteEyes(ctx, -12, 20, s.blink, 6.5);
    drawCuteSmile(ctx, 0, 4, 10);
  },

  octopus(ctx, pal, isColored, s) {
    const bodyCol = isColored ? pal.fill : "#f8fafc";
    const spotCol = isColored ? pal.bgTint : "#e2e8f0";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // 6 playfully splayed wavy tentacles tucked cleanly beneath head
    ctx.fillStyle = bodyCol;
    const armConfigs = [
      { bx: -54, tx: -84, ty: 108, phase: 0 },
      { bx: -34, tx: -52, ty: 120, phase: 1.0 },
      { bx: -12, tx: -18, ty: 124, phase: 2.0 },
      { bx: 12, tx: 18, ty: 124, phase: 3.0 },
      { bx: 34, tx: 52, ty: 120, phase: 4.0 },
      { bx: 54, tx: 84, ty: 108, phase: 5.0 },
    ];
    for (const arm of armConfigs) {
      const sway = Math.sin(s.t * 4.5 + arm.phase) * 8;
      const tipX = arm.tx + sway;
      ctx.beginPath();
      ctx.moveTo(arm.bx - 9, 24);
      ctx.quadraticCurveTo((arm.bx + tipX) * 0.5 - 10, 74, tipX - 9, arm.ty);
      ctx.arc(tipX, arm.ty, 9, Math.PI, 0, true);
      ctx.quadraticCurveTo((arm.bx + tipX) * 0.5 + 10, 74, arm.bx + 9, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Big rounded head
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(0, -28, 88, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute spots
    ctx.fillStyle = spotCol;
    ctx.beginPath();
    ctx.arc(-44, -68, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(52, -56, 9, 0, Math.PI * 2);
    ctx.fill();

    if (isColored) {
      drawGloss(ctx, -40, -68, 18, 10, -0.5, 0.35);
      // Rising ocean bubbles
      for (let b = 0; b < 3; b++) {
        const bp = (s.t * 0.7 + b * 0.33) % 1;
        const bx = (b === 0 ? -112 : b === 1 ? 112 : -96);
        const by = 40 - bp * 150;
        ctx.fillStyle = "rgba(186, 230, 253, 0.75)";
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 6 + (b % 2) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    drawCuteEyes(ctx, -24, 30, s.blink, 8);
    drawCheeks(ctx, -4, 52, isColored);
    drawCuteSmile(ctx, 0, -6, 13);
  },

  flower(ctx, pal, isColored, s) {
    const petalCol = isColored ? pal.fill : "#f8fafc";
    const centerCol = isColored ? "#facc15" : "#e2e8f0";
    const stemCol = isColored ? "#22c55e" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Stem + leaf
    ctx.fillStyle = stemCol;
    ctx.beginPath();
    ctx.roundRect(-10, 42, 20, 96, 8);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(36, 98, 32, 14, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6 flower petals
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(Math.sin(s.t * 2) * 0.08);
    ctx.fillStyle = petalCol;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -66, 34, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Center circle
    ctx.fillStyle = centerCol;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCuteEyes(ctx, -6, 18, s.blink, 6.5);
    drawCheeks(ctx, 10, 30, isColored);
    drawCuteSmile(ctx, 0, 6, 11);
    ctx.restore();
  },

  ice_cream(ctx, pal, isColored, s) {
    const scoopCol = isColored ? pal.fill : "#f8fafc";
    const coneCol = isColored ? "#f59e0b" : "#e2e8f0";
    const cherryCol = isColored ? "#ef4444" : "#cbd5e1";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Cone
    ctx.fillStyle = coneCol;
    ctx.beginPath();
    ctx.moveTo(-64, -8);
    ctx.lineTo(64, -8);
    ctx.lineTo(0, 134);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Waffle criss-cross
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-36, 22);
    ctx.lineTo(20, 78);
    ctx.moveTo(36, 22);
    ctx.lineTo(-20, 78);
    ctx.stroke();

    // Big pink scoop + ruffles
    ctx.lineWidth = 5.5;
    ctx.fillStyle = scoopCol;
    ctx.beginPath();
    ctx.arc(0, -34, 74, Math.PI, 0);
    ctx.arc(48, -12, 24, 0, Math.PI);
    ctx.arc(0, -12, 24, 0, Math.PI);
    ctx.arc(-48, -12, 24, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cherry on top
    ctx.fillStyle = cherryCol;
    ctx.beginPath();
    ctx.arc(0, -118, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Colorful sprinkles
    if (isColored) {
      const sprinkles = [[-42, -56, 0.4, "#facc15"], [44, -52, -0.5, "#38bdf8"], [16, -78, 0.2, "#ffffff"], [-16, -80, -0.3, "#facc15"]];
      for (const [sx, sy, rot, scol] of sprinkles) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = scol;
        ctx.beginPath();
        ctx.roundRect(-7, -3, 14, 6, 3);
        ctx.fill();
        ctx.restore();
      }
    }

    if (isColored) drawGloss(ctx, -34, -68, 16, 10, -0.5, 0.42);
    drawCuteEyes(ctx, -42, 24, s.blink, 7);
    drawCheeks(ctx, -24, 42, isColored);
    drawCuteSmile(ctx, 0, -28, 11);
  },

  bear(ctx, pal, isColored, s) {
    const furCol = isColored ? pal.fill : "#f8fafc";
    const muzCol = isColored ? "#fde68a" : "#e2e8f0";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Round ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = furCol;
      ctx.beginPath();
      ctx.arc(dir * 66, -86, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = muzCol;
      ctx.beginPath();
      ctx.arc(dir * 66, -86, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cute rounded bear arms
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 70, 50);
      ctx.rotate(dir * 0.45);
      ctx.fillStyle = furCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Chubby body
    ctx.fillStyle = furCol;
    ctx.beginPath();
    ctx.ellipse(0, 62, 68, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = muzCol;
    ctx.beginPath();
    ctx.ellipse(0, 68, 40, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute seated bear feet
    for (const dir of [-1, 1]) {
      ctx.fillStyle = furCol;
      ctx.beginPath();
      ctx.ellipse(dir * 42, 118, 22, 15, dir * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = muzCol;
      ctx.beginPath();
      ctx.ellipse(dir * 42, 120, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = furCol;
    ctx.beginPath();
    ctx.ellipse(0, -32, 86, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Muzzle
    ctx.fillStyle = muzCol;
    ctx.beginPath();
    ctx.ellipse(0, -12, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCuteEyes(ctx, -42, 34, s.blink, 8);
    drawCheeks(ctx, -18, 56, isColored);
    ctx.fillStyle = OUTLINE_COLOR;
    ctx.beginPath();
    ctx.ellipse(0, -18, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCuteSmile(ctx, 0, -8, 12);
  },

  acorn(ctx, pal, isColored, s) {
    const nutCol = isColored ? pal.fill : "#f8fafc";
    const capCol = isColored ? pal.shade : "#e2e8f0";

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Stem
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.roundRect(-10, -132, 20, 44, 8);
    ctx.fill();
    ctx.stroke();

    // Nut body
    ctx.fillStyle = nutCol;
    ctx.beginPath();
    ctx.moveTo(-78, -32);
    ctx.bezierCurveTo(-84, 58, -32, 118, 0, 130);
    ctx.bezierCurveTo(32, 118, 84, 58, 78, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Textured cap
    ctx.fillStyle = capCol;
    ctx.beginPath();
    ctx.ellipse(0, -48, 92, 52, 0, Math.PI, 0);
    ctx.roundRect(-92, -52, 184, 28, 14);
    ctx.fill();
    ctx.stroke();

    if (isColored) drawGloss(ctx, -42, 16, 12, 28, 0.25, 0.32);
    drawCuteEyes(ctx, 18, 28, s.blink, 7.5);
    drawCheeks(ctx, 36, 46, isColored);
    drawCuteSmile(ctx, 0, 30, 12);
  },

  hat(ctx, pal, isColored, s) {
    const hatCol = isColored ? pal.fill : "#f8fafc";
    const bandCol = isColored ? "#facc15" : "#e2e8f0";
    const eyeCol = isColored ? "#ffffff" : OUTLINE_COLOR;

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Crown
    ctx.fillStyle = hatCol;
    ctx.beginPath();
    ctx.roundRect(-78, -116, 156, 168, 18);
    ctx.fill();
    ctx.stroke();

    // Ribbon band
    ctx.fillStyle = bandCol;
    ctx.beginPath();
    ctx.rect(-78, 6, 156, 30);
    ctx.fill();
    ctx.stroke();

    // Brim
    ctx.fillStyle = hatCol;
    ctx.beginPath();
    ctx.ellipse(0, 48, 132, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCuteEyes(ctx, -48, 28, s.blink, 8, eyeCol);
    drawCuteSmile(ctx, 0, -28, 14, eyeCol);
  },

  black_cat(ctx, pal, isColored, s) {
    const furCol = isColored ? pal.fill : "#f8fafc";
    const earCol = isColored ? "#f472b6" : "#e2e8f0";
    const featureCol = isColored ? "#fde047" : OUTLINE_COLOR;

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Swishing tail
    ctx.strokeStyle = furCol;
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(56, 84);
    ctx.quadraticCurveTo(126, 48, 108, -18 + Math.sin(s.t * 4) * 14);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.5;

    // Ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = furCol;
      ctx.beginPath();
      ctx.moveTo(dir * 24, -76);
      ctx.lineTo(dir * 74, -124);
      ctx.lineTo(dir * 76, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = earCol;
      ctx.beginPath();
      ctx.moveTo(dir * 38, -74);
      ctx.lineTo(dir * 66, -104);
      ctx.lineTo(dir * 66, -54);
      ctx.closePath();
      ctx.fill();
    }

    // Body
    ctx.fillStyle = furCol;
    ctx.beginPath();
    ctx.ellipse(0, 62, 66, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.ellipse(0, -30, 82, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCuteEyes(ctx, -38, 32, s.blink, 9, featureCol);
    // Cute cat whiskers
    ctx.strokeStyle = isColored ? "#94a3b8" : "#cbd5e1";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 46, -24);
      ctx.lineTo(dir * 78, -30);
      ctx.moveTo(dir * 46, -14);
      ctx.lineTo(dir * 78, -14);
      ctx.stroke();
    }
    ctx.fillStyle = earCol;
    ctx.beginPath();
    ctx.ellipse(0, -18, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCuteSmile(ctx, 0, -8, 12, isColored ? "#f8fafc" : OUTLINE_COLOR);
  },

  snowman(ctx, pal, isColored, s) {
    const snowCol = isColored ? "#ffffff" : "#e2e8f0";
    const scarfCol = isColored ? "#ef4444" : "#cbd5e1";
    const noseCol = isColored ? "#f97316" : "#cbd5e1";

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Bottom snowball
    ctx.fillStyle = snowCol;
    ctx.beginPath();
    ctx.arc(0, 56, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scarf
    ctx.fillStyle = scarfCol;
    ctx.beginPath();
    ctx.roundRect(-52, -16, 104, 24, 12);
    ctx.fill();
    ctx.stroke();

    // Head snowball
    ctx.fillStyle = snowCol;
    ctx.beginPath();
    ctx.arc(0, -58, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCuteEyes(ctx, -68, 20, s.blink, 6.5);
    drawCheeks(ctx, -48, 30, isColored, "rgba(255, 107, 139, 0.45)");
    // Carrot nose
    ctx.fillStyle = noseCol;
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(36, -46);
    ctx.lineTo(0, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCuteSmile(ctx, 0, -34, 12);

    // Subtle falling winter snowflakes
    if (isColored) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#93c5fd";
      ctx.lineWidth = 2;
      for (const [fx, fyOff] of [[-104, 0], [108, 0.45], [-92, 0.78]]) {
        const fy = -110 + ((s.t * 0.45 + fyOff) % 1) * 210;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  },

  sheep(ctx, pal, isColored, s) {
    const woolCol = isColored ? "#ffffff" : "#e2e8f0";
    const woolAccent = isColored ? "#cbd5e1" : "#94a3b8";
    const faceCol = isColored ? "#fef3c7" : "#cbd5e1";
    const legCol = isColored ? "#fde68a" : "#cbd5e1";
    const hoofCol = isColored ? "#334155" : "#475569";
    const earInnerCol = isColored ? "#fda4af" : "#94a3b8";
    const noseCol = isColored ? "#fb7185" : "#64748b";
    const outline = "#0f172a";
    const earBob = isColored ? Math.sin(s.t * 3.5) * 0.05 : 0;

    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Back legs (tucked slightly higher and shaded for depth)
    for (const fx of [-50, 50]) {
      ctx.fillStyle = isColored ? "#e2c48d" : "#94a3b8";
      ctx.beginPath();
      ctx.roundRect(fx - 9, 64, 18, 44, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hoofCol;
      ctx.beginPath();
      ctx.roundRect(fx - 10, 98, 20, 18, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Front legs with cute dark hooves resting above shadow
    for (const fx of [-25, 25]) {
      ctx.fillStyle = legCol;
      ctx.beginPath();
      ctx.roundRect(fx - 10, 68, 20, 48, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hoofCol;
      ctx.beginPath();
      ctx.roundRect(fx - 11, 106, 22, 20, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Cute fluffy wool tail peeking on the right
    ctx.fillStyle = woolCol;
    ctx.beginPath();
    ctx.arc(90, 20, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy oval wool body (stroked outer puffs first, then filled smoothly so internal seams disappear)
    const bodyPuffs = [
      [-66, 0, 34],
      [-80, 26, 32],
      [-56, 52, 34],
      [-20, 60, 34],
      [22, 60, 34],
      [58, 50, 34],
      [78, 24, 32],
      [64, -2, 34],
      [0, -20, 40],
      [0, 24, 54],
    ];
    ctx.fillStyle = woolCol;
    for (const [px, py, pr] of bodyPuffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    for (const [px, py, pr] of bodyPuffs) {
      ctx.moveTo(px + pr, py);
      ctx.arc(px, py, pr, 0, Math.PI * 2);
    }
    ctx.fill();

    // Subtle fluffy wool texture curls on body
    if (isColored) {
      ctx.strokeStyle = woolAccent;
      ctx.lineWidth = 3.2;
      for (const [cx, cy, r] of [[-46, 30, 12], [48, 28, 12], [0, 52, 13]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5;
    }

    // Drooping floppy sheep ears (extending cleanly out past the wool for clear lamb silhouette)
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 38, -50);
      ctx.rotate(dir * (0.42 + earBob));
      ctx.fillStyle = faceCol;
      ctx.beginPath();
      ctx.ellipse(dir * 27, 6, 29, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = earInnerCol;
      ctx.beginPath();
      ctx.ellipse(dir * 27, 7, 18, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tapered cute lamb head (wider rounded cheeks, soft narrow chin)
    ctx.fillStyle = faceCol;
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.bezierCurveTo(46, -82, 48, -36, 34, -10);
    ctx.quadraticCurveTo(18, 12, 0, 12);
    ctx.quadraticCurveTo(-18, 12, -34, -10);
    ctx.bezierCurveTo(-48, -36, -46, -82, 0, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft wool crown tuft on top of forehead
    const headTuft = [
      [-20, -78, 18],
      [0, -84, 22],
      [20, -78, 18],
    ];
    ctx.fillStyle = woolCol;
    for (const [tx, ty, tr] of headTuft) {
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    for (const [tx, ty, tr] of headTuft) {
      ctx.moveTo(tx + tr, ty);
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    }
    ctx.fill();

    // Face features: kawaii eyes, rosy cheeks, tiny pink lamb nose & Y-smile
    drawCuteEyes(ctx, -40, 18, s.blink, 6.8, outline);
    drawCheeks(ctx, -24, 26, isColored);

    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -11);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, -11, 6, 0.05 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, -11, 6, 0.1 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = noseCol;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.quadraticCurveTo(0, -30, 8, -26);
    ctx.quadraticCurveTo(4, -18, 0, -18);
    ctx.quadraticCurveTo(-4, -18, -8, -26);
    ctx.closePath();
    ctx.fill();
  },
};

export function hasColorProp(propId) {
  return Boolean(PROP_PAINTERS[propId]);
}

/**
 * Draws any color prop deterministically in one of 3 modes:
 *  - "outline": clean coloring-book sketch
 *  - "outline_fill": paint wave rising from bottom to top (progress 0..1)
 *  - "revealed": full vivid color + bounce/blink
 */
export function drawColorProp(ctx, propId, colorSpec, mode = "revealed", progress = 1, t = 0) {
  const painter = PROP_PAINTERS[propId] || PROP_PAINTERS.apple;
  const pal = {
    fill: colorSpec?.fill || "#ef4444",
    shade: colorSpec?.shade || "#dc2626",
    stroke: colorSpec?.stroke || "#7f1d1d",
    bgTint: colorSpec?.bgTint || "#fee2e2",
  };
  const blink = (t % 2.4) > 2.24;
  const state = { t, blink, progress };

  // Soft ground shadow beneath every prop for storybook 3D depth
  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.11)";
  ctx.beginPath();
  ctx.ellipse(0, 136, 76, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (mode === "outline") {
    painter(ctx, pal, false, state);
    return;
  }

  if (mode === "revealed" || progress >= 0.995) {
    painter(ctx, pal, true, state);
    return;
  }

  // 1) Sketch base on top half
  painter(ctx, pal, false, state);

  // 2) Rising paint-wave clip from y=+155 up to y=-155
  const p = clamp01(progress);
  const topY = 155 - p * 310;
  const waveAmp = Math.sin(p * Math.PI) * 14;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-180, 180);
  ctx.lineTo(-180, topY);
  for (let x = -180; x <= 180; x += 18) {
    const wy = topY + Math.sin(x * 0.045 + t * 9) * waveAmp;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(180, 180);
  ctx.closePath();
  ctx.clip();

  painter(ctx, pal, true, state);
  ctx.restore();

  // 3) Subtle bubbly paint droplets rising along the meniscus
  if (p > 0.05 && p < 0.95) {
    ctx.save();
    for (let k = 0; k < 4; k++) {
      const bx = -72 + k * 48 + Math.sin(t * 4 + k * 2) * 8;
      const by = topY - 12 - ((t * 45 + k * 17) % 28);
      const br = 5 + (k % 2) * 3;
      ctx.fillStyle = pal.fill;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
