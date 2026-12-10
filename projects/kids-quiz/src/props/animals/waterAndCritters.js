import {
  drawCheeks,
  drawEyes,
  drawGloss,
  drawSingleEye,
  drawSmile,
  drawWaterWave,
  drawWSmile,
  pickCol,
  strokeCol,
} from "./shared.js";

export const WATER_AND_CRITTERS = {
  dolphin(ctx, isSil, s) {
    const body = pickCol(isSil, "#38bdf8");
    const belly = pickCol(isSil, "#e0f2fe");
    const sc = strokeCol(isSil);
    const leap = Math.sin(s.t * 3.5) * 8;

    ctx.save();
    ctx.translate(0, -10 + leap);
    ctx.rotate(-0.18 + Math.sin(s.t * 3.5) * 0.08);
    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Dorsal fin
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-12, -52);
    ctx.quadraticCurveTo(-24, -106, -54, -92);
    ctx.quadraticCurveTo(-40, -68, -44, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tail flukes
    ctx.beginPath();
    ctx.moveTo(-88, 22);
    ctx.quadraticCurveTo(-136, -12, -138, -40);
    ctx.quadraticCurveTo(-110, -24, -96, 6);
    ctx.quadraticCurveTo(-126, 22, -134, 52);
    ctx.quadraticCurveTo(-104, 42, -80, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Flipper
    ctx.beginPath();
    ctx.ellipse(24, 34, 20, 38, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sleek arched dolphin body + bottlenose snout
    const traceDolphin = () => {
      ctx.beginPath();
      ctx.moveTo(-92, 22);
      ctx.bezierCurveTo(-68, -62, 54, -76, 98, -14);
      ctx.quadraticCurveTo(134, -8, 134, 6);
      ctx.quadraticCurveTo(106, 18, 86, 16);
      ctx.bezierCurveTo(36, 46, -48, 42, -92, 22);
      ctx.closePath();
    };
    traceDolphin();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceDolphin();
      ctx.clip();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(12, 34, 90, 28, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    traceDolphin();
    ctx.stroke();

    if (!isSil) {
      drawGloss(ctx, 18, -36, 28, 10, 0.1, 0.38);
      ctx.fillStyle = "#0f172a";
      if (s.blink) {
        ctx.beginPath();
        ctx.arc(68, -18, 7, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(68, -18, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(65.5, -20.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSmile(ctx, 98, -4, 14);
    }
    ctx.restore();

    drawWaterWave(ctx, 90, s.t, isSil);
  },

  penguin(ctx, isSil, s) {
    const suit = pickCol(isSil, "#1e293b");
    const belly = pickCol(isSil, "#ffffff");
    const beak = pickCol(isSil, "#f97316");
    const sc = strokeCol(isSil);
    const waddle = Math.sin(s.t * 5) * 0.08;

    ctx.save();
    ctx.rotate(waddle);
    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Orange webbed feet
    for (const dir of [-1, 1]) {
      ctx.fillStyle = beak;
      ctx.beginPath();
      ctx.ellipse(dir * 34, 114, 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Outstretched flippers angled cleanly upward for unmistakable penguin silhouette
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 64, 18);
      ctx.rotate(dir * (0.45 + Math.sin(s.t * 8 + dir) * 0.18));
      ctx.fillStyle = suit;
      ctx.beginPath();
      ctx.ellipse(dir * 24, 6, 18, 44, dir * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Plump penguin body + head
    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.ellipse(0, 44, 72, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -44, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute penguin beak peeking right in silhouette too!
    ctx.fillStyle = beak;
    ctx.beginPath();
    ctx.moveTo(48, -50);
    ctx.lineTo(86, -40);
    ctx.lineTo(48, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Snow-white belly & face patch
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(4, 50, 50, 56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-14, -44, 24, 0, Math.PI * 2);
      ctx.arc(22, -44, 24, 0, Math.PI * 2);
      ctx.ellipse(6, -26, 38, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyes(ctx, -46, 18, s.blink, 7.5, "#0f172a", false, 8);
      drawCheeks(ctx, -28, 30, "rgba(255, 107, 139, 0.56)", 10, 6.5);
    }
    ctx.restore();
  },

  octopus(ctx, isSil, s) {
    const body = pickCol(isSil, "#8b5cf6");
    const spot = pickCol(isSil, "#ddd6fe");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // All 8 wiggly arms fanning gracefully outward so silhouette reads OCTOPUS!
    ctx.fillStyle = body;
    for (let i = 0; i < 8; i++) {
      const fan = (i - 3.5) * 0.22;
      const baseX = (i - 3.5) * 18;
      const tipX = (i - 3.5) * 34 + Math.sin(s.t * 4.5 + i) * 10;
      const tipY = 114 - Math.abs(i - 3.5) * 8;
      ctx.beginPath();
      ctx.moveTo(baseX - 9, 10);
      ctx.quadraticCurveTo(baseX + fan * 34, 68, tipX - 9, tipY);
      ctx.arc(tipX, tipY, 9.5, Math.PI, 0, true);
      ctx.quadraticCurveTo(baseX + 14 + fan * 34, 68, baseX + 9, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Big rounded octopus head
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, -32, 86, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(-44, -72, 13, 0, Math.PI * 2);
      ctx.arc(48, -62, 10, 0, Math.PI * 2);
      ctx.fill();

      drawGloss(ctx, -38, -72, 18, 10, -0.5, 0.35);
      drawEyes(ctx, -28, 28, s.blink, 8);
      drawCheeks(ctx, -8, 50);
      drawSmile(ctx, 0, -10, 14);

      // Rising ocean bubbles
      for (let b = 0; b < 3; b++) {
        const bp = (s.t * 0.7 + b * 0.33) % 1;
        const bx = b === 0 ? -112 : b === 1 ? 112 : -94;
        const by = 40 - bp * 150;
        ctx.fillStyle = "rgba(186, 230, 253, 0.78)";
        ctx.strokeStyle = "#0284c7";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, 6 + (b % 2) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  },

  shark(ctx, isSil, s) {
    const body = pickCol(isSil, "#0284c7");
    const belly = pickCol(isSil, "#f8fafc");
    const sc = strokeCol(isSil);
    const swim = Math.sin(s.t * 4) * 5;

    ctx.save();
    ctx.translate(0, swim);
    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Tall shark dorsal fin!
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-24, -42);
    ctx.quadraticCurveTo(-18, -116, -54, -106);
    ctx.quadraticCurveTo(-48, -66, -58, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crescent shark tail fin
    ctx.beginPath();
    ctx.moveTo(-88, 10);
    ctx.lineTo(-136, -44);
    ctx.quadraticCurveTo(-116, 4, -104, 14);
    ctx.lineTo(-130, 56);
    ctx.quadraticCurveTo(-96, 36, -78, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pectoral fin
    ctx.beginPath();
    ctx.moveTo(10, 32);
    ctx.quadraticCurveTo(-10, 84, -36, 72);
    ctx.quadraticCurveTo(-18, 46, -12, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torpedo body
    const traceShark = () => {
      ctx.beginPath();
      ctx.moveTo(-92, 16);
      ctx.bezierCurveTo(-56, -68, 66, -74, 122, -6);
      ctx.quadraticCurveTo(132, 10, 104, 24);
      ctx.bezierCurveTo(50, 54, -44, 46, -92, 16);
      ctx.closePath();
    };
    traceShark();
    ctx.fill();

    if (!isSil) {
      ctx.save();
      traceShark();
      ctx.clip();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(22, 42, 96, 32, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    traceShark();
    ctx.stroke();

    if (!isSil) {
      drawGloss(ctx, 22, -32, 26, 9, 0.1, 0.35);
      // Gills
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 4;
      for (const gx of [12, 24, 36]) {
        ctx.beginPath();
        ctx.arc(gx, 0, 14, -0.4, 0.5);
        ctx.stroke();
      }

      // Friendly shark eye
      drawSingleEye(ctx, 72, -16, s.blink, 7.5);

      // Big smiling shark mouth with cute triangular teeth
      ctx.fillStyle = "#be123c";
      ctx.strokeStyle = sc;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(62, 10);
      ctx.quadraticCurveTo(92, 22, 114, 6);
      ctx.quadraticCurveTo(88, 36, 62, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      for (const tx of [74, 86, 98]) {
        ctx.beginPath();
        ctx.moveTo(tx - 5, 13);
        ctx.lineTo(tx + 5, 13);
        ctx.lineTo(tx, 21);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    drawWaterWave(ctx, 88, s.t + 1.2, isSil);
  },

  hippo(ctx, isSil, s) {
    const skin = pickCol(isSil, "#a855f7");
    const snout = pickCol(isSil, "#d8b4fe");
    const belly = pickCol(isSil, "#e9d5ff");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // 3/4 side-profile chunky hippo (unmistakable silhouette!)
    // Tiny tail
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(-104, 48, 16, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stubby hippo legs
    for (const lx of [-66, -34, 18, 48]) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.roundRect(lx - 14, 62, 28, 52, 12);
      ctx.fill();
      ctx.stroke();
    }

    // Big barrel hippo body
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(-28, 34, 76, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(-26, 50, 48, 32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny round top ears
    for (const ex of [16, 48]) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(ex, -70, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(38, -24, 52, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Giant bulbous hippo snout sticking right!
    ctx.fillStyle = snout;
    ctx.beginPath();
    ctx.ellipse(84, -2, 48, 36, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawSingleEye(ctx, 44, -38, s.blink, 7.5);
      ctx.fillStyle = "#581c87";
      ctx.beginPath();
      ctx.ellipse(104, -14, 7, 10, 0.2, 0, Math.PI * 2);
      ctx.ellipse(82, -16, 6, 9, 0.1, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 88, 6, 24);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = sc;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(96, 12, 12, 13, 4);
      ctx.fill();
      ctx.stroke();
    }

    drawWaterWave(ctx, 106, s.t + 0.5, isSil);
  },

  flamingo(ctx, isSil, s) {
    const pink = pickCol(isSil, "#f43f5e");
    const wing = pickCol(isSil, "#fda4af");
    const leg = pickCol(isSil, "#fb923c");
    const sc = strokeCol(isSil);
    const sway = Math.sin(s.t * 2.5) * 0.05;

    ctx.save();
    ctx.rotate(sway);
    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Standing on ONE tall leg + tucked second leg!
    ctx.strokeStyle = isSil ? sc : leg;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(0, 126);
    ctx.moveTo(-16, 126);
    ctx.lineTo(16, 126);
    // Tucked leg bent up!
    ctx.moveTo(16, 40);
    ctx.lineTo(34, 72);
    ctx.lineTo(-10, 72);
    ctx.stroke();

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;

    // Fluffy tail feathers
    ctx.fillStyle = pink;
    ctx.beginPath();
    ctx.ellipse(-56, 22, 28, 16, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Body
    ctx.fillStyle = pink;
    ctx.beginPath();
    ctx.ellipse(-6, 16, 62, 42, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wing
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.ellipse(-12, 16, 40, 24, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Graceful S-curved flamingo neck
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = sc;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(32, 4);
    ctx.bezierCurveTo(64, -36, -6, -78, 28, -104);
    ctx.stroke();
    if (!isSil) {
      ctx.strokeStyle = pink;
      ctx.lineWidth = 16;
      ctx.stroke();
    }
    ctx.restore();

    // Head
    ctx.fillStyle = pink;
    ctx.beginPath();
    ctx.arc(34, -106, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hooked downward flamingo beak
    ctx.fillStyle = pickCol(isSil, "#ffffff");
    ctx.beginPath();
    ctx.moveTo(52, -112);
    ctx.quadraticCurveTo(86, -110, 84, -84);
    ctx.quadraticCurveTo(70, -82, 54, -96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.moveTo(74, -100);
      ctx.quadraticCurveTo(85, -96, 84, -84);
      ctx.lineTo(72, -88);
      ctx.closePath();
      ctx.fill();

      drawSingleEye(ctx, 38, -110, s.blink, 5.5);
    }
    ctx.restore();
  },

  turtle(ctx, isSil, s) {
    const shell = pickCol(isSil, "#15803d");
    const shellRim = pickCol(isSil, "#fbbf24");
    const skin = pickCol(isSil, "#4ade80");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Tiny tail
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-84, 52);
    ctx.lineTo(-116, 62);
    ctx.lineTo(-84, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sturdy turtle legs
    for (const lx of [-54, 46]) {
      ctx.beginPath();
      ctx.roundRect(lx - 18, 60, 36, 48, 14);
      ctx.fill();
      ctx.stroke();
    }

    // Neck + round turtle head
    ctx.beginPath();
    ctx.ellipse(98, 22, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // High domed shell house!
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.arc(-10, 56, 86, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shell rim
    ctx.fillStyle = shellRim;
    ctx.beginPath();
    ctx.roundRect(-100, 48, 180, 22, 11);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Shell scute pattern
      ctx.fillStyle = "#22c55e";
      for (const [sx, sy, sr] of [[-46, 22, 18], [-10, -2, 22], [28, 22, 18]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawGloss(ctx, -38, -6, 18, 8, -0.5, 0.35);

      // Cute turtle eye & smile
      ctx.fillStyle = "#0f172a";
      if (s.blink) {
        ctx.beginPath();
        ctx.arc(106, 14, 6.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(106, 14, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(104, 12, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSmile(ctx, 108, 26, 10);
    }
  },

  butterfly(ctx, isSil, s) {
    const wing1 = pickCol(isSil, "#ec4899");
    const wing2 = pickCol(isSil, "#a855f7");
    const body = pickCol(isSil, "#1e293b");
    const sc = strokeCol(isSil);
    const flap = 0.84 + Math.sin(s.t * 9) * 0.16;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir * flap, 1);

      ctx.fillStyle = wing1;
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.bezierCurveTo(98, -120, 150, -40, 100, 20);
      ctx.quadraticCurveTo(52, 26, 8, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = wing2;
      ctx.beginPath();
      ctx.moveTo(8, 14);
      ctx.bezierCurveTo(96, 18, 108, 110, 42, 104);
      ctx.quadraticCurveTo(16, 78, 8, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isSil) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(74, -36, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(54, 58, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Antenna
      ctx.beginPath();
      ctx.moveTo(4, -54);
      ctx.quadraticCurveTo(24, -104, 44, -96);
      ctx.stroke();
      ctx.fillStyle = pickCol(isSil, "#fde047");
      ctx.beginPath();
      ctx.arc(44, -96, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 22, 16, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pickCol(isSil, "#fde047");
    ctx.beginPath();
    ctx.arc(0, -44, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawEyes(ctx, -48, 9, s.blink, 5);
      drawSmile(ctx, 0, -38, 7);
    }
  },

  hedgehog(ctx, isSil, s) {
    const quills = pickCol(isSil, "#78350f");
    const face = pickCol(isSil, "#fde68a");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Cute paws tucked cleanly beneath hedgehog belly
    for (const fx of [-42, 34]) {
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(fx, 78, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Spiky hedgehog quill crown (radial spikes!)
    ctx.fillStyle = quills;
    ctx.beginPath();
    const spikes = 13;
    for (let i = 0; i <= spikes; i++) {
      const ang = Math.PI * 0.92 + (i / spikes) * Math.PI * 1.16;
      const rOuter = i % 2 === 0 ? 116 : 92;
      const px = -14 + Math.cos(ang) * rOuter;
      const py = 20 + Math.sin(ang) * rOuter;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.quadraticCurveTo(-14, 96, -120, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute round face & pointed nose on right
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.ellipse(36, 36, 68, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little round ear
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(10, -14, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointed snout tip
    ctx.beginPath();
    ctx.moveTo(82, 22);
    ctx.quadraticCurveTo(124, 34, 88, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark nose tip
    ctx.fillStyle = sc;
    ctx.beginPath();
    ctx.arc(108, 36, 9, 0, Math.PI * 2);
    ctx.fill();

    if (!isSil) {
      drawSingleEye(ctx, 52, 24, s.blink, 7.5);
      ctx.fillStyle = "rgba(255, 107, 139, 0.56)";
      ctx.beginPath();
      ctx.ellipse(62, 42, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 74, 42, 10);
    }
  },

  owl(ctx, isSil, s) {
    const feather = pickCol(isSil, "#8b5cf6");
    const belly = pickCol(isSil, "#ede9fe");
    const beak = pickCol(isSil, "#facc15");
    const sc = strokeCol(isSil);
    const headTilt = Math.sin(s.t * 2.2) * 0.08;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Wooden perch branch
    ctx.fillStyle = pickCol(isSil, "#78350f");
    ctx.beginPath();
    ctx.roundRect(-124, 102, 248, 24, 12);
    ctx.fill();
    ctx.stroke();

    // Folded wings
    for (const dir of [-1, 1]) {
      ctx.fillStyle = pickCol(isSil, "#6d28d9");
      ctx.beginPath();
      ctx.ellipse(dir * 62, 42, 26, 54, dir * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = feather;
    ctx.beginPath();
    ctx.ellipse(0, 38, 66, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, 52, 44, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 3.5;
      for (const [fx, fy] of [[-16, 42], [16, 42], [0, 62]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 8, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle = sc;
      ctx.lineWidth = 5.5;
    }

    // Talons on branch
    for (const dir of [-1, 1]) {
      ctx.fillStyle = beak;
      ctx.beginPath();
      ctx.ellipse(dir * 26, 102, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rotating owl head + pointed ear tufts
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(headTilt);

    for (const dir of [-1, 1]) {
      ctx.fillStyle = feather;
      ctx.beginPath();
      ctx.moveTo(dir * 28, -42);
      ctx.lineTo(dir * 72, -78);
      ctx.lineTo(dir * 66, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 72, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Giant round owl eye rings
      for (const dir of [-1, 1]) {
        ctx.fillStyle = "#fef9c3";
        ctx.beginPath();
        ctx.arc(dir * 28, -4, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawEyes(ctx, -4, 28, s.blink, 11);

      ctx.fillStyle = beak;
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(12, 8);
      ctx.lineTo(0, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  },

  chameleon(ctx, isSil, s) {
    const hue = Math.round((s.t * 45) % 360);
    const skin = pickCol(isSil, `hsl(${hue}, 78%, 48%)`);
    const crest = pickCol(isSil, "#facc15");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Branch
    ctx.fillStyle = pickCol(isSil, "#78350f");
    ctx.beginPath();
    ctx.roundRect(-128, 62, 256, 22, 11);
    ctx.fill();
    ctx.stroke();

    // Curled spiral chameleon tail!
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = sc;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-48, 42);
    ctx.bezierCurveTo(-132, 48, -138, -46, -86, -42);
    ctx.bezierCurveTo(-56, -40, -64, 4, -92, 0);
    ctx.stroke();
    if (!isSil) {
      ctx.strokeStyle = skin;
      ctx.lineWidth = 13;
      ctx.stroke();
    }
    ctx.restore();

    // Legs gripping branch
    for (const lx of [-24, 34]) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.roundRect(lx - 9, 44, 18, 28, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Spiky back crest
    ctx.fillStyle = crest;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const bx = -46 + i * 17;
      const by = -28 - Math.sin((i / 5) * Math.PI) * 28;
      ctx.moveTo(bx - 10, by + 18);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + 10, by + 18);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body
    const traceChamBody = () => {
      ctx.beginPath();
      ctx.ellipse(2, 14, 70, 48, -0.08, 0, Math.PI * 2);
    };
    ctx.fillStyle = skin;
    traceChamBody();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceChamBody();
      ctx.clip();
      ctx.fillStyle = `hsl(${(hue + 55) % 360}, 85%, 64%)`;
      for (const sx of [-28, 0, 26]) {
        ctx.beginPath();
        ctx.roundRect(sx, -40, 12, 108, 6);
        ctx.fill();
      }
      ctx.restore();
    }
    traceChamBody();
    ctx.stroke();

    // Helmeted chameleon head + cone snout
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(32, -40);
    ctx.lineTo(54, -84);
    ctx.quadraticCurveTo(106, -54, 122, -8);
    ctx.quadraticCurveTo(104, 24, 52, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Iconic independent swivel chameleon eye!
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(76, -18, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const lookX = 76 + Math.cos(s.t * 3.5) * 6;
      const lookY = -18 + Math.sin(s.t * 4.2) * 5;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(lookX, lookY, 8, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 94, 4, 10);
    }
  },

  squirrel(ctx, isSil, s) {
    const fur = pickCol(isSil, "#ea580c");
    const cream = pickCol(isSil, "#ffedd5");
    const sc = strokeCol(isSil);
    const tailSway = Math.sin(s.t * 4.5) * 0.08;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Giant fluffy S-curved bushy tail!
    ctx.save();
    ctx.translate(22, 62);
    ctx.rotate(tailSway);
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.moveTo(0, 32);
    ctx.bezierCurveTo(116, 44, 134, -124, 48, -138);
    ctx.bezierCurveTo(0, -142, 12, -62, 24, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = "#fdba74";
      ctx.beginPath();
      ctx.ellipse(58, -62, 22, 42, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Tufted ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(-18 + dir * 32, -88, 13, 28, dir * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-16, 56, 52, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.ellipse(-16, 62, 30, 40, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cute feet
    for (const fx of [-42, 10]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(fx, 118, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-18, -32, 62, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little acorn held in paws!
    ctx.save();
    ctx.translate(-52, 44);
    ctx.fillStyle = pickCol(isSil, "#b45309");
    ctx.beginPath();
    ctx.ellipse(0, 6, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pickCol(isSil, "#78350f");
    ctx.beginPath();
    ctx.ellipse(0, -10, 22, 11, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (!isSil) {
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.ellipse(-18, -14, 34, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -40, 24, s.blink, 7.5, "#0f172a", false, -18);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(-18, -22, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawWSmile(ctx, -18, -12, 11);
    }
  },

  parrot(ctx, isSil, s) {
    const red = pickCol(isSil, "#ef4444");
    const yellow = pickCol(isSil, "#facc15");
    const blue = pickCol(isSil, "#3b82f6");
    const green = pickCol(isSil, "#22c55e");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Long colorful tail feathers below perch
    ctx.fillStyle = blue;
    ctx.beginPath();
    ctx.moveTo(-26, 62);
    ctx.lineTo(-44, 138);
    ctx.lineTo(-10, 128);
    ctx.lineTo(-4, 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Perch branch
    ctx.fillStyle = pickCol(isSil, "#78350f");
    ctx.beginPath();
    ctx.roundRect(-108, 80, 216, 20, 10);
    ctx.fill();
    ctx.stroke();

    // Head crest feathers
    ctx.fillStyle = yellow;
    ctx.beginPath();
    ctx.ellipse(-12, -112, 12, 26, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, -114, 12, 28, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Body + head
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.ellipse(-6, 22, 54, 66, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -52, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rainbow wing
    ctx.save();
    ctx.translate(-30, 24);
    ctx.rotate(Math.sin(s.t * 4) * 0.08);
    const traceWing = () => {
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 52, 0.25, 0, Math.PI * 2);
    };
    ctx.fillStyle = green;
    traceWing();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceWing();
      ctx.clip();
      ctx.fillStyle = yellow;
      ctx.fillRect(-40, -56, 80, 28);
      ctx.fillStyle = blue;
      ctx.fillRect(-40, 18, 80, 40);
      ctx.restore();
    }
    traceWing();
    ctx.stroke();
    ctx.restore();

    // Curved parrot beak
    ctx.fillStyle = pickCol(isSil, "#f59e0b");
    ctx.beginPath();
    ctx.moveTo(42, -62);
    ctx.quadraticCurveTo(88, -58, 76, -18);
    ctx.quadraticCurveTo(56, -24, 42, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Claws on perch
    for (const fx of [-16, 16]) {
      ctx.fillStyle = pickCol(isSil, "#f59e0b");
      ctx.beginPath();
      ctx.ellipse(fx, 82, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (!isSil) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(16, -58, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawSingleEye(ctx, 18, -58, s.blink, 7.5);
    }
  },

  bee(ctx, isSil, s) {
    const yellow = pickCol(isSil, "#facc15");
    const stripe = pickCol(isSil, "#1c1917");
    const wing = pickCol(isSil, "rgba(224, 242, 254, 0.90)");
    const sc = strokeCol(isSil);
    const buzz = Math.sin(s.t * 24) * 0.24;

    ctx.save();
    ctx.rotate(-0.08);
    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Far wing & near translucent wing rising clearly above body for iconic bee silhouette!
    ctx.save();
    ctx.translate(-16, -24);
    ctx.rotate(-0.55 + buzz * 0.7);
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.ellipse(-18, -34, 24, 54, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sharp little stinger at back-left
    ctx.fillStyle = stripe;
    ctx.beginPath();
    ctx.moveTo(-88, 12);
    ctx.lineTo(-124, 22);
    ctx.lineTo(-88, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plump oval bee abdomen with clipped dark bands
    const traceBeeAbdomen = () => {
      ctx.beginPath();
      ctx.ellipse(-26, 18, 66, 48, 0.08, 0, Math.PI * 2);
    };
    ctx.fillStyle = yellow;
    traceBeeAbdomen();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceBeeAbdomen();
      ctx.clip();
      ctx.fillStyle = stripe;
      for (const sx of [-66, -34, -2]) {
        ctx.beginPath();
        ctx.ellipse(sx, 18, 11, 56, 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    traceBeeAbdomen();
    ctx.stroke();

    // Near wing above abdomen
    ctx.save();
    ctx.translate(-4, -20);
    ctx.rotate(-0.2 + buzz);
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.ellipse(-16, -42, 26, 58, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Antennae
    for (const [ax, tx, ty] of [[44, 62, -96], [64, 92, -88]]) {
      ctx.beginPath();
      ctx.moveTo(ax, -36);
      ctx.quadraticCurveTo(ax + 8, -82, tx, ty);
      ctx.stroke();
      ctx.fillStyle = yellow;
      ctx.beginPath();
      ctx.arc(tx, ty, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head on right
    ctx.fillStyle = yellow;
    ctx.beginPath();
    ctx.arc(54, 4, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawEyes(ctx, -4, 18, s.blink, 7.5, "#0f172a", false, 58);
      ctx.fillStyle = "rgba(255, 107, 139, 0.56)";
      ctx.beginPath();
      ctx.ellipse(42, 16, 10, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 64, 16, 12);
    }
    ctx.restore();
  },

  beaver(ctx, isSil, s) {
    const fur = pickCol(isSil, "#9a3412");
    const muz = pickCol(isSil, "#fed7aa");
    const tail = pickCol(isSil, "#57534e");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Flat paddle beaver tail! (iconic silhouette)
    ctx.save();
    ctx.translate(58, 78);
    ctx.rotate(-0.22 + Math.sin(s.t * 4) * 0.08);
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.ellipse(38, 0, 52, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!isSil) {
      ctx.strokeStyle = "#292524";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -14);
      ctx.lineTo(44, 14);
      ctx.moveTo(28, -18);
      ctx.lineTo(68, 10);
      ctx.moveTo(4, 14);
      ctx.lineTo(44, -14);
      ctx.stroke();
      ctx.strokeStyle = sc;
      ctx.lineWidth = 5.5;
    }
    ctx.stroke();
    ctx.restore();

    // Small round ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.arc(dir * 52, -78, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Chubby body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-6, 56, 66, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = muz;
      ctx.beginPath();
      ctx.ellipse(-6, 62, 36, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little chopped wooden log held in front!
    ctx.save();
    ctx.translate(-38, 56);
    ctx.rotate(-0.18);
    ctx.fillStyle = pickCol(isSil, "#b45309");
    ctx.beginPath();
    ctx.roundRect(-48, -14, 96, 28, 10);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(-44, 0, 7, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(-6, -34, 68, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = muz;
      ctx.beginPath();
      ctx.ellipse(-6, -12, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Iconic two big buck teeth!
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = sc;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-18, -2, 11, 16, 3);
      ctx.roundRect(-5, -2, 11, 16, 3);
      ctx.fill();
      ctx.stroke();

      drawEyes(ctx, -44, 24, s.blink, 7.5, "#0f172a", false, -6);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(-6, -22, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawWSmile(ctx, -6, -12, 11);
    }
  },
};
