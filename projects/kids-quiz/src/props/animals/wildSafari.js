import {
  drawCheeks,
  drawEyes,
  drawGloss,
  drawSingleEye,
  drawSmile,
  drawWSmile,
  pickCol,
  strokeCol,
} from "./shared.js";

export const WILD_SAFARI = {
  lion(ctx, isSil, s) {
    const fur = pickCol(isSil, "#fbbf24");
    const mane = pickCol(isSil, "#c2410c");
    const muz = pickCol(isSil, "#fef3c7");
    const sc = strokeCol(isSil);
    const tailWag = Math.sin(s.t * 4.5) * 12;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Tufted lion tail
    ctx.save();
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(58, 78);
    ctx.quadraticCurveTo(118, 66 + tailWag, 114, 18 + tailWag);
    ctx.stroke();
    ctx.fillStyle = mane;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(114, 14 + tailWag, 14, 20, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 68, 66, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Paws
    for (const dir of [-1, 1]) {
      ctx.fillStyle = muz;
      ctx.beginPath();
      ctx.ellipse(dir * 34, 120, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Scalloped lion mane (12 puffs around head!)
    ctx.fillStyle = mane;
    const puffs = 12;
    for (let i = 0; i < puffs; i++) {
      const a = (i / puffs) * Math.PI * 2 + Math.sin(s.t * 2.5) * 0.03;
      const mx = Math.cos(a) * 76;
      const my = -32 + Math.sin(a) * 72;
      ctx.beginPath();
      ctx.arc(mx, my, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, -32, 76, 0, Math.PI * 2);
    ctx.fill();

    // Round ears peeking through mane
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.arc(dir * 52, -88, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Face
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(0, -30, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = muz;
      ctx.beginPath();
      ctx.ellipse(0, -10, 28, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -40, 24, s.blink, 7.5);
      drawCheeks(ctx, -18, 42);
      ctx.fillStyle = "#7c2d12";
      ctx.beginPath();
      ctx.moveTo(-10, -20);
      ctx.lineTo(10, -20);
      ctx.lineTo(0, -9);
      ctx.closePath();
      ctx.fill();
      drawWSmile(ctx, 0, -8, 12);
    }
  },

  elephant(ctx, isSil, s) {
    const skin = pickCol(isSil, "#93c5fd");
    const earIn = pickCol(isSil, "#fbcfe8");
    const tusk = pickCol(isSil, "#ffffff");
    const sc = strokeCol(isSil);
    const trunkBob = Math.sin(s.t * 3.5) * 8;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Giant fan ears (tucked slightly left/back so trunk sticks out cleanly on right)
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 54, -36);
      ctx.rotate(dir * Math.sin(s.t * 3) * 0.06);
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(dir * 22, 4, 42, 62, dir * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = earIn;
        ctx.beginPath();
        ctx.ellipse(dir * 22, 8, 25, 42, dir * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Chubby elephant body
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(-6, 62, 70, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sturdy legs
    for (const dir of [-1, 1]) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.roundRect(-6 + dir * 36 - 18, 92, 36, 38, 14);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(-6, -34, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Long trunk extending clearly forward-right past ear!
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = sc;
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(8, -12);
    ctx.bezierCurveTo(36, 26, 126, 22 + trunkBob, 118, -58 + trunkBob);
    ctx.stroke();
    if (!isSil) {
      ctx.strokeStyle = skin;
      ctx.lineWidth = 23;
      ctx.stroke();

      // Animated water droplets spraying out of trunk!
      for (let i = 0; i < 5; i++) {
        const p = (s.t * 1.4 + i * 0.2) % 1;
        const dx = 118 + (i - 2) * 14 * p;
        const dy = -70 + trunkBob - Math.sin(p * Math.PI) * 52;
        ctx.fillStyle = "#38bdf8";
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 6 * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Cute white tusks
    for (const dir of [-1, 1]) {
      ctx.fillStyle = tusk;
      ctx.beginPath();
      ctx.moveTo(-6 + dir * 20, -12);
      ctx.quadraticCurveTo(-6 + dir * 42, 12, -6 + dir * 24, 24);
      ctx.quadraticCurveTo(-6 + dir * 16, 8, -6 + dir * 14, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (!isSil) {
      drawGloss(ctx, -34, -72, 18, 10, -0.5, 0.35);
      drawEyes(ctx, -44, 24, s.blink, 7.5, "#0f172a", false, -6);
      drawCheeks(ctx, -22, 42);
    }
  },

  giraffe(ctx, isSil, s) {
    const coat = pickCol(isSil, "#facc15");
    const spot = pickCol(isSil, "#b45309");
    const muz = pickCol(isSil, "#fef3c7");
    const sc = strokeCol(isSil);
    const sway = Math.sin(s.t * 2.4) * 0.05;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Lower body
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-18, 84, 60, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Legs
    for (const lx of [-52, -24, 12, 34]) {
      ctx.beginPath();
      ctx.roundRect(lx - 8, 96, 16, 36, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Long tall neck + head
    ctx.save();
    ctx.translate(12, 62);
    ctx.rotate(sway);

    // Mane bumps along back of neck
    ctx.fillStyle = spot;
    for (const my of [-32, -58, -84, -110]) {
      ctx.beginPath();
      ctx.arc(-20, my, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tall neck
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(-24, 8);
    ctx.lineTo(-14, -126);
    ctx.lineTo(24, -126);
    ctx.lineTo(30, 8);
    ctx.closePath();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = spot;
      for (const [sx, sy, sr] of [[2, -26, 11], [-4, -64, 10], [8, -96, 12]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.stroke();

    // Ossicone horns & side ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(dir * 38, -148, 18, 9, dir * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(dir * 14 - 4, -196, 8, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(dir * 14, -198, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(8, -142, 34, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Muzzle
    ctx.fillStyle = muz;
    ctx.beginPath();
    ctx.ellipse(14, -124, 26, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawEyes(ctx, -148, 14, s.blink, 6.5, "#0f172a", false, 8);
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(8, -128, 3.5, 0, Math.PI * 2);
      ctx.arc(22, -128, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Happy smile with tiny tongue neatly tucked inside mouth
      ctx.fillStyle = "#881337";
      ctx.beginPath();
      ctx.arc(15, -118, 8.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#c084fc";
      ctx.beginPath();
      ctx.ellipse(16, -114, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  tiger(ctx, isSil, s) {
    const fur = pickCol(isSil, "#fb923c");
    const stripe = pickCol(isSil, "#1e293b");
    const belly = pickCol(isSil, "#fff7ed");
    const sc = strokeCol(isSil);
    const tailWag = Math.sin(s.t * 5) * 14;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Long swishing tiger tail
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(56, 80);
    ctx.quadraticCurveTo(130, 56 + tailWag, 114, -12 + tailWag * 0.5);
    ctx.stroke();
    if (!isSil) {
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 13;
      ctx.stroke();
    }
    ctx.restore();

    // Round tiger ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.arc(dir * 62, -88, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = belly;
        ctx.beginPath();
        ctx.arc(dir * 62, -88, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 62, 66, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, 72, 36, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Paws
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(dir * 34, 118, 23, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head with fluffy side cheek tufts (classic tiger silhouette!)
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -32, 86, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 74, -36);
      ctx.lineTo(dir * 102, -24);
      ctx.lineTo(dir * 82, -10);
      ctx.lineTo(dir * 96, 4);
      ctx.lineTo(dir * 68, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (!isSil) {
      // Bold tiger stripes
      ctx.fillStyle = stripe;
      for (const sx of [-18, 0, 18]) {
        ctx.beginPath();
        ctx.roundRect(sx - 4, -92, 8, 24, 4);
        ctx.fill();
      }
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * 64, -38, 18, 5, dir * 0.2, 0, Math.PI * 2);
        ctx.ellipse(dir * 54, 58, 16, 5, dir * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, -10, 32, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyes(ctx, -40, 30, s.blink, 8);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(-11, -20);
      ctx.lineTo(11, -20);
      ctx.lineTo(0, -9);
      ctx.closePath();
      ctx.fill();
      drawWSmile(ctx, 0, -8, 13);
    }
  },

  zebra(ctx, isSil, s) {
    const coat = pickCol(isSil, "#ffffff");
    const stripe = pickCol(isSil, "#0f172a");
    const sc = strokeCol(isSil);
    const hop = Math.sin(s.t * 5) * 4;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Striped tail
    ctx.save();
    ctx.translate(-74, 24);
    ctx.rotate(Math.sin(s.t * 4) * 0.14);
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-52, 16, -46, 68);
    ctx.quadraticCurveTo(-20, 52, -8, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Legs
    for (const [lx, dy] of [[-50, hop], [-22, -hop * 0.5], [22, hop * 0.5], [50, -hop]]) {
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.roundRect(lx - 11, 56, 22, 62 + dy * 0.25, 8);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = stripe;
        ctx.fillRect(lx - 10, 74, 20, 8);
        ctx.fillRect(lx - 10, 96, 20, 16);
      }
    }

    // Body with clipped zebra stripes
    const traceZebraBody = () => {
      ctx.beginPath();
      ctx.ellipse(-10, 36, 72, 44, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = coat;
    traceZebraBody();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceZebraBody();
      ctx.clip();
      ctx.fillStyle = stripe;
      for (const sx of [-54, -30, -6, 18, 42]) {
        ctx.beginPath();
        ctx.roundRect(sx, -12, 11, 88, 5);
        ctx.fill();
      }
      ctx.restore();
    }
    traceZebraBody();
    ctx.stroke();

    // Spiky mohawk mane along neck
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.moveTo(16, -8);
    ctx.lineTo(0, -32);
    ctx.lineTo(18, -46);
    ctx.lineTo(2, -68);
    ctx.lineTo(24, -80);
    ctx.lineTo(38, -104);
    ctx.lineTo(54, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Neck blending smoothly into chest
    const traceZebraNeck = () => {
      ctx.beginPath();
      ctx.moveTo(16, 22);
      ctx.lineTo(34, -76);
      ctx.lineTo(72, -66);
      ctx.lineTo(60, 34);
      ctx.closePath();
    };
    ctx.fillStyle = coat;
    traceZebraNeck();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceZebraNeck();
      ctx.clip();
      ctx.fillStyle = stripe;
      for (const ny of [-52, -28, -4]) {
        ctx.fillRect(20, ny, 48, 9);
      }
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(16, 22);
    ctx.lineTo(34, -76);
    ctx.moveTo(72, -66);
    ctx.lineTo(60, 34);
    ctx.stroke();

    // Ears
    for (const [ex, rot] of [[42, -0.25], [64, 0.08]]) {
      ctx.save();
      ctx.translate(ex, -82);
      ctx.rotate(rot);
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(0, -18, 10, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Head + muzzle
    const traceZebraHead = () => {
      ctx.beginPath();
      ctx.moveTo(34, -80);
      ctx.quadraticCurveTo(78, -90, 120, -44);
      ctx.quadraticCurveTo(128, -22, 100, -16);
      ctx.quadraticCurveTo(62, -18, 36, -34);
      ctx.closePath();
    };
    ctx.fillStyle = coat;
    traceZebraHead();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceZebraHead();
      ctx.clip();
      ctx.fillStyle = stripe;
      ctx.beginPath();
      ctx.roundRect(52, -88, 9, 44, 4);
      ctx.roundRect(74, -84, 9, 44, 4);
      ctx.fill();
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.ellipse(112, -32, 18, 16, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    traceZebraHead();
    ctx.stroke();

    if (!isSil) {
      drawSingleEye(ctx, 68, -56, s.blink, 7.5);
      drawSmile(ctx, 94, -22, 9);
    }
  },

  monkey(ctx, isSil, s) {
    const fur = pickCol(isSil, "#b45309");
    const face = pickCol(isSil, "#fde68a");
    const sc = strokeCol(isSil);
    const tailWag = Math.sin(s.t * 4.5) * 10;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Curled spiral monkey tail
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(46, 82);
    ctx.bezierCurveTo(128, 86, 134, -28 + tailWag, 88, -14 + tailWag);
    ctx.stroke();
    if (!isSil) {
      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    ctx.restore();

    // Big round side ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.arc(dir * 78, -36, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = face;
        ctx.beginPath();
        ctx.arc(dir * 78, -36, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Swinging arms
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 52, 34);
      ctx.rotate(dir * (-0.5 + Math.sin(s.t * 6 + dir) * 0.2));
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.roundRect(-12, -8, 24, 58, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 62, 56, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(0, 66, 34, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Feet
    for (const dir of [-1, 1]) {
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(dir * 30, 118, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.arc(0, -34, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair tuft on crown
    ctx.beginPath();
    ctx.moveTo(-12, -96);
    ctx.quadraticCurveTo(0, -124, 14, -96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Heart-like monkey face mask
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.arc(-22, -42, 28, 0, Math.PI * 2);
      ctx.arc(22, -42, 28, 0, Math.PI * 2);
      ctx.ellipse(0, -10, 48, 32, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyes(ctx, -40, 22, s.blink, 7.5);
      drawCheeks(ctx, -18, 40);
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.arc(-7, -20, 3.5, 0, Math.PI * 2);
      ctx.arc(7, -20, 3.5, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, -10, 22);
    }
  },

  panda(ctx, isSil, s) {
    const white = pickCol(isSil, "#ffffff");
    const black = pickCol(isSil, "#1e293b");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Bamboo stalk held by panda! (reads clearly in silhouette too)
    ctx.save();
    ctx.translate(78, 12);
    ctx.rotate(0.14);
    ctx.fillStyle = pickCol(isSil, "#22c55e");
    ctx.beginPath();
    ctx.roundRect(-10, -106, 20, 200, 8);
    ctx.fill();
    ctx.stroke();
    // Bamboo leaves
    ctx.beginPath();
    ctx.ellipse(24, -76, 26, 10, -0.35, 0, Math.PI * 2);
    ctx.ellipse(-22, -42, 22, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Round black ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = black;
      ctx.beginPath();
      ctx.arc(dir * 62, -88, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.ellipse(0, 62, 68, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Black shoulder band & paws
    ctx.fillStyle = black;
    if (!isSil) {
      ctx.beginPath();
      ctx.ellipse(0, 24, 60, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 46, 52, 22, 32, dir * -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(dir * 34, 118, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.ellipse(0, -34, 78, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Classic panda eye patches
      ctx.fillStyle = black;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * 30, -38, 22, 26, dir * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      drawEyes(ctx, -40, 30, s.blink, 6.5, "#0f172a", true);
      drawCheeks(ctx, -14, 50);
      ctx.fillStyle = black;
      ctx.beginPath();
      ctx.ellipse(0, -18, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawWSmile(ctx, 0, -8, 11);
    }
  },

  kangaroo(ctx, isSil, s) {
    const fur = pickCol(isSil, "#d97706");
    const belly = pickCol(isSil, "#fef3c7");
    const sc = strokeCol(isSil);
    const hop = Math.abs(Math.sin(s.t * 4.5)) * 10;

    ctx.save();
    ctx.translate(0, -hop);
    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Big strong kangaroo balancing tail!
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(-40, 74);
    ctx.quadraticCurveTo(-132, 92, -134, 46);
    ctx.quadraticCurveTo(-110, 44, -92, 66);
    ctx.quadraticCurveTo(-64, 74, -40, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tall kangaroo ears
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 24, -76);
      ctx.rotate(dir * 0.16);
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(0, -28, 16, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = "#fda4af";
        ctx.beginPath();
        ctx.ellipse(0, -26, 8, 25, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Long kangaroo hind feet
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(dir * 32, 118, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pear-shaped body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 54, 58, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly pouch + baby joey peeking out when revealed!
    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, 62, 42, 46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny baby joey head inside pouch
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(0, 48, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * 12, 24, 6, 14, dir * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawEyes(ctx, 44, 8, s.blink, 3.5);

      // Pouch pocket flap
      ctx.fillStyle = "#b45309";
      ctx.beginPath();
      ctx.ellipse(0, 74, 38, 26, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Cute tucked forepaws
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(dir * 42, 28, 18, 11, dir * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -34, 54, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, -18, 26, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -42, 22, s.blink, 7);
      drawCheeks(ctx, -24, 38);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(0, -24, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawWSmile(ctx, 0, -16, 10);
    }
    ctx.restore();
  },

  koala(ctx, isSil, s) {
    const fur = pickCol(isSil, "#94a3b8");
    const belly = pickCol(isSil, "#f1f5f9");
    const nose = pickCol(isSil, "#1e293b");
    const branch = pickCol(isSil, "#78350f");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Diagonal eucalyptus branch behind/beside koala
    ctx.save();
    ctx.rotate(-0.22);
    ctx.fillStyle = branch;
    ctx.beginPath();
    ctx.roundRect(-142, 48, 284, 30, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pickCol(isSil, "#22c55e");
    ctx.beginPath();
    ctx.ellipse(112, 34, 24, 11, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-110, 34, 24, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Big fluffy koala ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.arc(dir * 72, -52, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = belly;
        ctx.beginPath();
        ctx.arc(dir * 72, -52, 23, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 52, 58, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, 58, 34, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clinging arms
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(dir * 42, 46, 22, 16, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -34, 72, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Iconic big oval black koala nose!
      drawEyes(ctx, -42, 32, s.blink || Math.sin(s.t * 1.5) > 0.75, 7);
      drawCheeks(ctx, -20, 48);
      ctx.fillStyle = nose;
      ctx.beginPath();
      ctx.ellipse(0, -24, 18, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, 2, 12);
    }
  },

  deer(ctx, isSil, s) {
    const coat = pickCol(isSil, "#d97706");
    const belly = pickCol(isSil, "#fef3c7");
    const antler = pickCol(isSil, "#78350f");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Cute white deer tail
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(-74, 48, 16, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Slender legs
    for (const lx of [-46, -20, 18, 44]) {
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.roundRect(lx - 8, 62, 16, 62, 7);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-6, 48, 66, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Classic white fawn spots!
      ctx.fillStyle = belly;
      for (const [sx, sy] of [[-32, 36], [-10, 28], [-22, 54], [6, 46]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Graceful neck
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(14, -40, 38, 86, 16);
    ctx.fill();
    ctx.stroke();

    // Branching antlers! (huge silhouette signature)
    ctx.strokeStyle = isSil ? sc : antler;
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(30 + dir * 16, -78);
      ctx.quadraticCurveTo(30 + dir * 32, -124, 30 + dir * 48, -140);
      ctx.moveTo(30 + dir * 30, -106);
      ctx.lineTo(30 + dir * 12, -134);
      ctx.moveTo(30 + dir * 38, -120);
      ctx.lineTo(30 + dir * 60, -118);
      ctx.stroke();
    }

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    // Ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(30 + dir * 42, -66, 22, 11, dir * -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(32, -52, 46, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(36, -34, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -58, 18, s.blink, 7);
      drawCheeks(ctx, -40, 32);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(36, -40, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 36, -32, 9);
    }
  },
};
