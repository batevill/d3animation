import { STEP_DEFS, getStepIconSvg } from "./avatars.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function drawRoundedPill(ctx, x, y, text, bgColor, textColor = "#ffffff", fontSize = 24) {
  ctx.save();
  ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
  const w = ctx.measureText(text).width + 36;
  const h = fontSize + 20;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

function drawTractor(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);

  // Soft drop shadow
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.roundRect(-70, -76, 148, 158, 22);
  ctx.fill();

  // Rear oversized tires
  ctx.fillStyle = "#1a1d24";
  ctx.beginPath();
  ctx.roundRect(-78, 8, 28, 72, 8);
  ctx.roundRect(50, 8, 28, 72, 8);
  ctx.fill();

  // Front tires
  ctx.beginPath();
  ctx.roundRect(-58, -66, 20, 44, 6);
  ctx.roundRect(38, -66, 20, 44, 6);
  ctx.fill();

  // Green engine hood
  ctx.fillStyle = "#2b8a3e";
  ctx.beginPath();
  ctx.roundRect(-40, -78, 80, 96, 16);
  ctx.fill();
  ctx.fillStyle = "#40c057";
  ctx.beginPath();
  ctx.roundRect(-28, -68, 56, 56, 10);
  ctx.fill();

  // Exhaust pipe
  ctx.fillStyle = "#495057";
  ctx.beginPath();
  ctx.arc(-28, -42, 7, 0, Math.PI * 2);
  ctx.fill();

  // Yellow tractor cab roof
  ctx.fillStyle = "#f59f00";
  ctx.beginPath();
  ctx.roundRect(-54, -4, 108, 86, 18);
  ctx.fill();
  ctx.fillStyle = "#ffd43b";
  ctx.beginPath();
  ctx.roundRect(-42, 6, 84, 64, 12);
  ctx.fill();

  ctx.restore();
}

function drawSedan(ctx, x, y, color = "#212529", angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath();
  ctx.roundRect(-44, -84, 96, 178, 28);
  ctx.fill();

  // Headlight beams
  const grad = ctx.createLinearGradient(0, -90, 0, -190);
  grad.addColorStop(0, "rgba(255, 243, 191, 0.35)");
  grad.addColorStop(1, "rgba(255, 243, 191, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-32, -84);
  ctx.lineTo(-56, -185);
  ctx.lineTo(56, -185);
  ctx.lineTo(32, -84);
  ctx.closePath();
  ctx.fill();

  // Car body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-46, -88, 92, 176, 28);
  ctx.fill();

  // Windshield & rear glass
  ctx.fillStyle = "#495057";
  ctx.beginPath();
  ctx.roundRect(-36, -48, 72, 104, 16);
  ctx.fill();

  // Roof highlight
  ctx.fillStyle = color === "#212529" ? "#343a40" : "#fa5252";
  ctx.beginPath();
  ctx.roundRect(-30, -22, 60, 58, 10);
  ctx.fill();

  // Taillights
  ctx.fillStyle = "#ff4d4d";
  ctx.fillRect(-38, 80, 20, 6);
  ctx.fillRect(18, 80, 20, 6);

  ctx.restore();
}

function drawRoadBase(ctx, W, H, scrollY, solidLine = false) {
  // Lush grass background
  ctx.fillStyle = "#cde5a7";
  ctx.fillRect(0, 0, W, H);

  // Subtle mowed grass stripes
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  const stripeH = 120;
  const offset = scrollY % (stripeH * 2);
  for (let y = -stripeH * 2 + offset; y < H + stripeH; y += stripeH * 2) {
    ctx.fillRect(0, y, W, stripeH);
  }

  const roadW = 340;
  const roadX = W / 2 - roadW / 2;

  // Road shoulders
  ctx.fillStyle = "#adb5bd";
  ctx.fillRect(roadX - 16, 0, roadW + 32, H);

  // Asphalt
  ctx.fillStyle = "#3a3f47";
  ctx.fillRect(roadX, 0, roadW, H);

  // Crisp white edge lines
  ctx.fillStyle = "#f8f9fa";
  ctx.fillRect(roadX + 10, 0, 8, H);
  ctx.fillRect(roadX + roadW - 18, 0, 8, H);

  // Center divider
  if (solidLine) {
    ctx.fillRect(W / 2 - 5, 0, 10, H);
  } else {
    const dashLen = 48;
    const gap = 42;
    const period = dashLen + gap;
    const startY = (scrollY % period) - period;
    for (let y = startY; y < H + period; y += period) {
      ctx.fillRect(W / 2 - 5, y, 10, dashLen);
    }
  }
  return { roadX, roadW };
}

function drawForbiddenMark(ctx, x, y, radius = 42) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#e03131";
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  const r = radius * 0.42;
  ctx.beginPath();
  ctx.moveTo(-r, -r);
  ctx.lineTo(r, r);
  ctx.moveTo(r, -r);
  ctx.lineTo(-r, r);
  ctx.stroke();
  ctx.restore();
}

function drawYieldSign(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#e03131";
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-36, -28);
  ctx.lineTo(36, -28);
  ctx.lineTo(0, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWarningTriangle(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#e03131";
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(36, 30);
  ctx.lineTo(-36, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#181c24";
  ctx.font = "900 34px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", 0, 10);
  ctx.restore();
}

/**
 * Main deterministic renderer for the simulation canvas at timestamp t.
 */
export function renderTrafficCanvas(ctx, t, activeCue) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const scene = activeCue ? activeCue.scene : "ending";
  const localT = activeCue ? Math.max(0, t - activeCue.start) : 0;
  const sceneDur = activeCue ? Math.max(0.1, activeCue.end - activeCue.start) : 1;
  const p = clamp01(localT / sceneDur);

  const scrollY = t * 180;
  const solidCenter = ["intersection", "crosswalk", "bridge", "railway", "blind_hill"].includes(scene);

  // 1. Base scrolling road
  const { roadX, roadW } = drawRoadBase(ctx, W, H, scrollY, solidCenter);

  const rightLaneX = W / 2 + roadW * 0.25;
  const leftLaneX = W / 2 - roadW * 0.25;
  const tractorY = 470;
  let carX = rightLaneX;
  let carY = 735;
  let carAngle = 0;

  // 2. Scene-specific environmental hazards
  if (scene === "hook") {
    // Overtaking trajectory dotted arrow + X circle
    ctx.save();
    ctx.strokeStyle = "#f59f00";
    ctx.lineWidth = 11;
    ctx.setLineDash([22, 16]);
    ctx.lineDashOffset = -t * 70;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rightLaneX - 10, 640);
    ctx.quadraticCurveTo(leftLaneX - 10, 560, leftLaneX, 410);
    ctx.quadraticCurveTo(leftLaneX, 240, rightLaneX, 175);
    ctx.stroke();
    ctx.restore();

    // Arrowhead
    ctx.fillStyle = "#f59f00";
    ctx.beginPath();
    ctx.moveTo(rightLaneX + 12, 165);
    ctx.lineTo(rightLaneX - 24, 172);
    ctx.lineTo(rightLaneX - 4, 204);
    ctx.closePath();
    ctx.fill();

    drawForbiddenMark(ctx, leftLaneX, 390, 48);
  } else if (scene === "problem") {
    // Alex peeks slightly left impatiently
    const peek = Math.sin(p * Math.PI) * 34;
    carX = rightLaneX - peek;
    carAngle = -Math.sin(p * Math.PI) * 0.12;
    drawRoundedPill(ctx, rightLaneX + 145, tractorY - 75, "TRACTOR 20 KM/H", "#2b8a3e", "#ffffff", 22);
  } else if (scene === "intersection") {
    // Signalized crossroad in first half, minor unsignalized crossroad in second half
    const showMinor = p > 0.52;
    const crossY = showMinor ? lerp(-160, 290, clamp01((p - 0.52) / 0.35)) : lerp(180, 280, clamp01(p / 0.35));

    // Horizontal road
    ctx.fillStyle = "#adb5bd";
    ctx.fillRect(0, crossY - 126, W, 252);
    ctx.fillStyle = "#3a3f47";
    ctx.fillRect(0, crossY - 110, W, 220);

    // Cross road dashed lines
    ctx.fillStyle = "#f8f9fa";
    for (let x = 20; x < W; x += 80) {
      if (x > roadX - 20 && x < roadX + roadW + 20) continue;
      ctx.fillRect(x, crossY - 4, 42, 8);
    }

    if (!showMinor) {
      // Traffic light pole
      ctx.fillStyle = "#181c24";
      ctx.beginPath();
      ctx.roundRect(roadX + roadW + 26, crossY + 128, 42, 108, 12);
      ctx.fill();
      const lightPhase = Math.floor(t * 2) % 2;
      ctx.fillStyle = lightPhase === 0 ? "#ff3b3b" : "#495057";
      ctx.beginPath();
      ctx.arc(roadX + roadW + 47, crossY + 154, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lightPhase === 1 ? "#40c057" : "#495057";
      ctx.beginPath();
      ctx.arc(roadX + roadW + 47, crossY + 208, 12, 0, Math.PI * 2);
      ctx.fill();

      drawRoundedPill(ctx, roadX + roadW + 145, crossY + 180, "SIGNALIZED", "#181c24", "#ffffff", 22);
      drawForbiddenMark(ctx, leftLaneX, crossY, 40);
    } else {
      drawYieldSign(ctx, roadX + roadW + 64, crossY + 168);
      drawRoundedPill(ctx, roadX + roadW + 170, crossY + 168, "MINOR ROAD", "#e03131", "#ffffff", 22);
      drawForbiddenMark(ctx, leftLaneX, crossY, 40);
    }
  } else if (scene === "crosswalk") {
    const zebraY = 270;
    // Zebra stripes
    ctx.fillStyle = "#f8f9fa";
    for (let x = roadX + 26; x < roadX + roadW - 30; x += 48) {
      ctx.fillRect(x, zebraY - 46, 26, 92);
    }

    // Pedestrian stepping across from behind tractor!
    const pedX = lerp(roadX + roadW - 35, leftLaneX + 10, clamp01(p * 1.15));
    ctx.save();
    // Blind spot cone from Alex's car past tractor
    ctx.fillStyle = "rgba(224, 49, 49, 0.22)";
    ctx.beginPath();
    ctx.moveTo(carX, carY - 70);
    ctx.lineTo(leftLaneX - 90, zebraY - 40);
    ctx.lineTo(rightLaneX - 35, zebraY - 40);
    ctx.closePath();
    ctx.fill();

    // Top-down pedestrian
    ctx.fillStyle = "#e03131";
    ctx.beginPath();
    ctx.ellipse(pedX, zebraY, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3c5a2";
    ctx.beginPath();
    ctx.arc(pedX, zebraY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b2d42";
    ctx.beginPath();
    ctx.arc(pedX, zebraY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawRoundedPill(ctx, W / 2, zebraY - 92, "PEDESTRIAN", "#e03131", "#ffffff", 24);
    drawRoundedPill(ctx, leftLaneX - 95, zebraY + 95, "BLIND SPOT", "#181c24", "#ffd43b", 22);
  } else if (scene === "bridge") {
    const riverY = 230;
    const riverH = 260;

    // Flowing blue river
    ctx.fillStyle = "#339af0";
    ctx.fillRect(0, riverY, W, riverH);
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    for (let i = 0; i < 6; i++) {
      const rx = ((t * 140 + i * 210) % (W + 120)) - 100;
      const ry = riverY + 35 + (i % 3) * 75;
      ctx.beginPath();
      ctx.roundRect(rx, ry, 75, 10, 5);
      ctx.fill();
    }

    // Re-draw asphalt bridge deck over the river + concrete parapets
    ctx.fillStyle = "#3a3f47";
    ctx.fillRect(roadX, riverY - 20, roadW, riverH + 40);
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(roadX + 10, riverY - 20, 8, riverH + 40);
    ctx.fillRect(roadX + roadW - 18, riverY - 20, 8, riverH + 40);
    ctx.fillRect(W / 2 - 5, riverY - 20, 10, riverH + 40);

    // Bridge side walls
    ctx.fillStyle = "#ced4da";
    ctx.fillRect(roadX - 22, riverY - 22, 22, riverH + 44);
    ctx.fillRect(roadX + roadW, riverY - 22, 22, riverH + 44);

    drawForbiddenMark(ctx, leftLaneX, riverY + riverH / 2, 42);
    drawRoundedPill(ctx, roadX + roadW + 145, riverY + 60, "BRIDGE", "#1971c2", "#ffffff", 24);
    drawRoundedPill(ctx, roadX + roadW + 145, riverY + 130, "ON TOP", "#181c24", "#ffffff", 20);
    drawRoundedPill(ctx, roadX + roadW + 145, riverY + 195, "UNDERNEATH", "#181c24", "#ffffff", 20);
  } else if (scene === "railway") {
    const railY = 250;
    // Gravel track bed
    ctx.fillStyle = "#8d7b68";
    ctx.fillRect(0, railY - 44, W, 88);

    // Wooden sleepers
    ctx.fillStyle = "#5c4033";
    for (let x = 14; x < W; x += 38) {
      ctx.fillRect(x, railY - 36, 16, 72);
    }

    // Steel rails
    ctx.fillStyle = "#dee2e6";
    ctx.fillRect(0, railY - 22, W, 8);
    ctx.fillRect(0, railY + 14, W, 8);

    // St. Andrew's cross sign on right
    ctx.save();
    ctx.translate(roadX + roadW + 80, railY + 115);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-28, -28);
    ctx.lineTo(28, 28);
    ctx.moveTo(28, -28);
    ctx.lineTo(-28, 28);
    ctx.stroke();
    ctx.strokeStyle = "#e03131";
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.restore();

    // 100m ruler along left shoulder
    ctx.save();
    const rx = roadX - 74;
    ctx.strokeStyle = "#fcc419";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(rx, railY + 55);
    ctx.lineTo(rx, 760);
    ctx.stroke();
    for (let y = railY + 60; y <= 760; y += 50) {
      ctx.beginPath();
      ctx.moveTo(rx - 12, y);
      ctx.lineTo(rx + 12, y);
      ctx.stroke();
    }
    ctx.restore();

    drawRoundedPill(ctx, roadX + roadW + 125, railY - 76, "RAILWAY", "#e03131", "#ffffff", 22);
    drawRoundedPill(ctx, rx - 85, 520, "100 m", "#fcc419", "#181c24", 24);
  } else if (scene === "blind_hill") {
    // Green hilltop crest at top of road
    ctx.save();
    ctx.fillStyle = "#74b816";
    ctx.beginPath();
    ctx.ellipse(W / 2, 70, 560, 175, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.ellipse(W / 2, 45, 420, 95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Oncoming red car suddenly emerging over the hill crest!
    const oncomingY = lerp(-40, 290, clamp01(p * 1.1));
    drawSedan(ctx, leftLaneX, oncomingY, "#e03131", Math.PI);

    drawWarningTriangle(ctx, roadX + roadW + 78, 355);
    drawRoundedPill(ctx, W / 2, 110, "HILL CREST", "#2b8a3e", "#ffffff", 24);
    drawRoundedPill(ctx, roadX + roadW + 165, 255, "NO VISIBILITY", "#e03131", "#ffffff", 22);
  }

  // 3. Draw main Tractor & Alex's Car (unless in Recap grid)
  if (scene !== "recap") {
    drawTractor(ctx, rightLaneX, tractorY);
    drawSedan(ctx, carX, carY, "#212529", carAngle);
    drawRoundedPill(ctx, carX + 128, carY, "ALEX", "#f59f00", "#ffffff", 22);
  }

  if (scene === "ending") {
    drawRoundedPill(ctx, carX - 115, carY - 95, "PATIENCE", "#2b8a3e", "#ffffff", 24);
  }

  // 4. Recap Fullscreen Overlay (5 big red badges + summary pill)
  if (scene === "recap") {
    ctx.fillStyle = "rgba(244, 246, 249, 0.90)";
    ctx.fillRect(0, 0, W, H);

    const positions = [
      [W * 0.25, 310],
      [W * 0.5, 310],
      [W * 0.75, 310],
      [W * 0.36, 560],
      [W * 0.64, 560],
    ];

    STEP_DEFS.forEach((step, idx) => {
      const [cx, cy] = positions[idx];
      const appear = clamp01((p - idx * 0.12) / 0.18);
      if (appear <= 0) return;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(appear, appear);

      // Red circle
      ctx.fillStyle = "#e03131";
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Simplified bold white icon inside circle
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      if (step.key === "intersection") {
        ctx.fillRect(-10, -34, 20, 68);
        ctx.fillRect(-34, -10, 68, 20);
      } else if (step.key === "crosswalk") {
        for (let k = -27; k <= 27; k += 18) ctx.fillRect(k - 5, -26, 10, 52);
      } else if (step.key === "bridge") {
        ctx.beginPath();
        ctx.moveTo(-34, -14);
        ctx.lineTo(34, -14);
        ctx.moveTo(-30, -14);
        ctx.lineTo(-30, 22);
        ctx.moveTo(30, -14);
        ctx.lineTo(30, 22);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 22, 18, Math.PI, 0);
        ctx.stroke();
      } else if (step.key === "railway") {
        ctx.beginPath();
        ctx.moveTo(-18, -30);
        ctx.lineTo(-18, 30);
        ctx.moveTo(18, -30);
        ctx.lineTo(18, 30);
        ctx.moveTo(-30, -16);
        ctx.lineTo(30, -16);
        ctx.moveTo(-30, 0);
        ctx.lineTo(30, 0);
        ctx.moveTo(-30, 16);
        ctx.lineTo(30, 16);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-26, 24);
        ctx.lineTo(26, -24);
        ctx.stroke();
      }

      // Label below
      ctx.fillStyle = "#181c24";
      ctx.font = "900 22px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(step.label, 0, 106);

      ctx.restore();
    });

    drawRoundedPill(ctx, W / 2, 790, "5 PLACES = ZERO OVERTAKING", "#e03131", "#ffffff", 30);
  }
}

export function updateProgressHeader(progressRowEl, scene) {
  const order = ["intersection", "crosswalk", "bridge", "railway", "blind_hill"];
  const currentIdx = order.indexOf(scene);
  const allDone = scene === "recap" || scene === "ending";

  STEP_DEFS.forEach((step, idx) => {
    const item = progressRowEl.children[idx];
    const circle = item.querySelector(".step-circle");
    const iconBox = item.querySelector(".step-icon");

    const isDone = allDone || (currentIdx !== -1 && idx < currentIdx);
    const isActive = !allDone && idx === currentIdx;

    circle.classList.toggle("done", isDone);
    circle.classList.toggle("active", isActive);
    item.classList.toggle("is-active", isActive);

    if (isDone || isActive) {
      iconBox.innerHTML = getStepIconSvg(step.key, isActive ? "#181c24" : "#ffffff");
    } else {
      iconBox.textContent = "?";
    }
  });
}

