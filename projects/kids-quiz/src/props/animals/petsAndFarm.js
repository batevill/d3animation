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

export const PETS_AND_FARM = {
  cat(ctx, isSil, s) {
    const fur = pickCol(isSil, "#fb923c");
    const lightFur = pickCol(isSil, "#ffedd5");
    const innerEar = pickCol(isSil, "#fda4af");
    const sc = strokeCol(isSil);
    const tailWag = Math.sin(s.t * 5) * 14;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Curled tail
    ctx.save();
    ctx.lineWidth = 24;
    ctx.strokeStyle = sc;
    ctx.beginPath();
    ctx.moveTo(52, 86);
    ctx.quadraticCurveTo(132, 62 + tailWag, 108, -14 + tailWag * 0.5);
    ctx.stroke();
    if (!isSil) {
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#f97316";
      ctx.stroke();
    }
    ctx.restore();

    // Pointy cat ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.moveTo(dir * 22, -74);
      ctx.lineTo(dir * 74, -132);
      ctx.lineTo(dir * 76, -38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = innerEar;
        ctx.beginPath();
        ctx.moveTo(dir * 36, -72);
        ctx.lineTo(dir * 65, -110);
        ctx.lineTo(dir * 66, -50);
        ctx.closePath();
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
      ctx.fillStyle = lightFur;
      ctx.beginPath();
      ctx.ellipse(0, 72, 36, 40, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Paws
    for (const dir of [-1, 1]) {
      ctx.fillStyle = lightFur;
      ctx.beginPath();
      ctx.ellipse(dir * 34, 118, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -30, 82, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Whiskers (outside head so silhouette reads cat!)
    ctx.strokeStyle = sc;
    ctx.lineWidth = 4.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 52, -22);
      ctx.lineTo(dir * 106, -32);
      ctx.moveTo(dir * 52, -10);
      ctx.lineTo(dir * 108, -8);
      ctx.stroke();
    }

    if (!isSil) {
      // Forehead tabby stripes
      ctx.fillStyle = "#ea580c";
      for (const sx of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.roundRect(sx - 4, -92, 8, 22, 4);
        ctx.fill();
      }
      drawEyes(ctx, -38, 30, s.blink, 8);
      drawCheeks(ctx, -18, 52);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(-10, -22);
      ctx.lineTo(10, -22);
      ctx.lineTo(0, -10);
      ctx.closePath();
      ctx.fill();
      drawWSmile(ctx, 0, -10, 12);
    }
  },

  dog(ctx, isSil, s) {
    const fur = pickCol(isSil, "#f59e0b");
    const earCol = pickCol(isSil, "#92400e");
    const muzzle = pickCol(isSil, "#fef3c7");
    const sc = strokeCol(isSil);
    const wag = Math.sin(s.t * 12) * 0.35;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Wagging tail (lifted clearly outside body for crisp silhouette)
    ctx.save();
    ctx.translate(58, 56);
    ctx.rotate(-0.45 + wag);
    ctx.fillStyle = earCol;
    ctx.beginPath();
    ctx.roundRect(0, -14, 62, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 62, 68, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = muzzle;
      ctx.beginPath();
      ctx.ellipse(0, 72, 38, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Red collar + golden bell
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-42, 16);
      ctx.quadraticCurveTo(0, 32, 42, 16);
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = sc;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 30, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Paws
    for (const dir of [-1, 1]) {
      ctx.fillStyle = earCol;
      ctx.strokeStyle = sc;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.ellipse(dir * 36, 118, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Floppy ears flared outward so dog silhouette is unmistakable
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 72, -52);
      ctx.rotate(dir * (-0.36 + Math.sin(s.t * 5 + dir) * 0.08));
      ctx.fillStyle = earCol;
      ctx.beginPath();
      ctx.ellipse(0, 38, 24, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -32, 80, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = muzzle;
      ctx.beginPath();
      ctx.ellipse(0, -14, 38, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      drawEyes(ctx, -44, 30, s.blink, 8);
      drawCheeks(ctx, -20, 52);

      // Cute pink tongue
      ctx.fillStyle = "#fb7185";
      ctx.strokeStyle = sc;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(0, -22, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      drawWSmile(ctx, 0, -12, 12);
    }
  },

  cow(ctx, isSil, s) {
    const body = pickCol(isSil, "#ffffff");
    const spot = pickCol(isSil, "#1e293b");
    const horn = pickCol(isSil, "#fde047");
    const snout = pickCol(isSil, "#fbcfe8");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Swishing cow tail
    ctx.save();
    ctx.strokeStyle = sc;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    const wag = Math.sin(s.t * 4) * 12;
    ctx.beginPath();
    ctx.moveTo(64, 70);
    ctx.quadraticCurveTo(116, 62 + wag, 118, 102 + wag);
    ctx.stroke();
    ctx.fillStyle = spot;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(118, 108 + wag, 12, 17, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Body
    const traceCowBody = () => {
      ctx.beginPath();
      ctx.ellipse(0, 62, 74, 62, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = body;
    traceCowBody();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceCowBody();
      ctx.clip();
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.ellipse(-44, 52, 32, 26, 0.4, 0, Math.PI * 2);
      ctx.ellipse(46, 82, 28, 22, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    traceCowBody();
    ctx.stroke();

    // Hooves
    for (const dir of [-1, 1]) {
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.roundRect(dir * 38 - 16, 104, 32, 26, 10);
      ctx.fill();
      ctx.stroke();
    }

    // Side ears & curved horns
    for (const dir of [-1, 1]) {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(dir * 82, -52, 28, 14, dir * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = horn;
      ctx.beginPath();
      ctx.moveTo(dir * 34, -92);
      ctx.quadraticCurveTo(dir * 66, -138, dir * 78, -96);
      ctx.quadraticCurveTo(dir * 56, -86, dir * 48, -80);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Head
    const traceCowHead = () => {
      ctx.beginPath();
      ctx.ellipse(0, -34, 72, 64, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = body;
    traceCowHead();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      traceCowHead();
      ctx.clip();
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.ellipse(-42, -64, 34, 28, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    traceCowHead();
    ctx.stroke();

    // Big rounded snout
    ctx.fillStyle = snout;
    ctx.beginPath();
    ctx.ellipse(0, 6, 56, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawEyes(ctx, -46, 28, s.blink, 8);
      // Nostrils
      ctx.fillStyle = "#be185d";
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * 20, 0, 6.5, 9, dir * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSmile(ctx, 0, 14, 16);

      // Cowbell
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(-14, 36);
      ctx.lineTo(14, 36);
      ctx.lineTo(18, 58);
      ctx.lineTo(-18, 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  },

  duck(ctx, isSil, s) {
    const body = pickCol(isSil, "#facc15");
    const wing = pickCol(isSil, "#eab308");
    const beak = pickCol(isSil, "#f97316");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Webbed feet
    for (const fx of [-36, 26]) {
      ctx.fillStyle = beak;
      ctx.beginPath();
      ctx.ellipse(fx, 118, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(-10, 46, 98, 66, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tail tip
    ctx.beginPath();
    ctx.moveTo(-92, 22);
    ctx.quadraticCurveTo(-138, -16, -106, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(36, -46, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tuft
    ctx.beginPath();
    ctx.ellipse(24, -108, 13, 22, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wing
    ctx.save();
    ctx.translate(-14, 42);
    ctx.rotate(Math.sin(s.t * 6) * 0.14);
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.ellipse(0, 12, 46, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Prominent orange duck bill
    ctx.fillStyle = beak;
    ctx.beginPath();
    ctx.ellipse(100, -36, 32, 16, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawGloss(ctx, -38, 10, 20, 10, -0.4, 0.35);
      ctx.fillStyle = "#0f172a";
      if (s.blink) {
        ctx.beginPath();
        ctx.arc(52, -58, 8, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(52, -58, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(49, -61, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255, 107, 139, 0.55)";
      ctx.beginPath();
      ctx.ellipse(30, -36, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  sheep(ctx, isSil, s) {
    const wool = pickCol(isSil, "#ffffff");
    const woolAccent = pickCol(isSil, "#cbd5e1");
    const face = pickCol(isSil, "#fef3c7");
    const legCol = pickCol(isSil, "#fde68a");
    const backLegCol = pickCol(isSil, "#e2c48d");
    const hoof = pickCol(isSil, "#334155");
    const sc = strokeCol(isSil);
    const earBob = Math.sin(s.t * 3.5) * 0.05;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Back legs
    for (const fx of [-50, 50]) {
      ctx.fillStyle = backLegCol;
      ctx.beginPath();
      ctx.roundRect(fx - 9, 64, 18, 44, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hoof;
      ctx.beginPath();
      ctx.roundRect(fx - 10, 98, 20, 18, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Front legs & hooves
    for (const fx of [-25, 25]) {
      ctx.fillStyle = legCol;
      ctx.beginPath();
      ctx.roundRect(fx - 10, 68, 20, 48, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hoof;
      ctx.beginPath();
      ctx.roundRect(fx - 11, 106, 22, 20, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Fluffy tail
    ctx.fillStyle = wool;
    ctx.beginPath();
    ctx.arc(90, 20, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wool body puffs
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
    ctx.fillStyle = wool;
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

    if (!isSil) {
      ctx.strokeStyle = woolAccent;
      ctx.lineWidth = 3.2;
      for (const [cx, cy, r] of [[-46, 30, 12], [48, 28, 12], [0, 52, 13]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      ctx.strokeStyle = sc;
      ctx.lineWidth = 5;
    }

    // Floppy lamb ears
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 38, -50);
      ctx.rotate(dir * (0.42 + earBob));
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(dir * 27, 6, 29, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = "#fda4af";
        ctx.beginPath();
        ctx.ellipse(dir * 27, 7, 18, 6.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Tapered cute lamb face
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.bezierCurveTo(46, -82, 48, -36, 34, -10);
    ctx.quadraticCurveTo(18, 12, 0, 12);
    ctx.quadraticCurveTo(-18, 12, -34, -10);
    ctx.bezierCurveTo(-48, -36, -46, -82, 0, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wool forehead curls
    const headTuft = [
      [-20, -78, 18],
      [0, -84, 22],
      [20, -78, 18],
    ];
    ctx.fillStyle = wool;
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

    if (!isSil) {
      drawEyes(ctx, -40, 18, s.blink, 6.8);
      drawCheeks(ctx, -24, 26);

      ctx.strokeStyle = sc;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, -11);
      ctx.stroke();
      drawWSmile(ctx, 0, -17, 12, sc);

      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.quadraticCurveTo(0, -30, 8, -26);
      ctx.quadraticCurveTo(4, -18, 0, -18);
      ctx.quadraticCurveTo(-4, -18, -8, -26);
      ctx.closePath();
      ctx.fill();
    }
  },

  horse(ctx, isSil, s) {
    const coat = pickCol(isSil, "#c2410c");
    const mane = pickCol(isSil, "#431407");
    const blaze = pickCol(isSil, "#fef3c7");
    const sc = strokeCol(isSil);
    const gallop = Math.sin(s.t * 6) * 6;

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Flowing tail
    ctx.save();
    ctx.translate(-74, 24);
    ctx.rotate(Math.sin(s.t * 5) * 0.14);
    ctx.fillStyle = mane;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-56, 12, -52, 74);
    ctx.quadraticCurveTo(-24, 58, -10, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4 legs with dark hooves
    for (const [lx, dy] of [[-52, gallop], [-24, -gallop * 0.5], [24, gallop * 0.5], [52, -gallop]]) {
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.roundRect(lx - 11, 56, 22, 64 + dy * 0.3, 9);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = mane;
        ctx.beginPath();
        ctx.roundRect(lx - 12, 102 + dy * 0.3, 24, 18, 6);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Body
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.ellipse(-10, 36, 74, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spiky mane behind neck
    ctx.fillStyle = mane;
    ctx.beginPath();
    ctx.moveTo(22, -16);
    ctx.lineTo(4, -36);
    ctx.lineTo(18, -50);
    ctx.lineTo(2, -72);
    ctx.lineTo(24, -84);
    ctx.lineTo(40, -108);
    ctx.lineTo(54, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Neck blending seamlessly into body without a hard shoulder seam
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.lineTo(36, -78);
    ctx.lineTo(74, -68);
    ctx.lineTo(62, 34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.lineTo(36, -78);
    ctx.moveTo(74, -68);
    ctx.lineTo(62, 34);
    ctx.stroke();

    // Upright equine ears
    for (const [ex, rot] of [[42, -0.25], [64, 0.08]]) {
      ctx.save();
      ctx.translate(ex, -84);
      ctx.rotate(rot);
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(0, -18, 10, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Horse head & long muzzle
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(34, -82);
    ctx.quadraticCurveTo(78, -94, 122, -46);
    ctx.quadraticCurveTo(132, -22, 102, -16);
    ctx.quadraticCurveTo(64, -18, 36, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      // Muzzle tip & white blaze
      ctx.fillStyle = blaze;
      ctx.beginPath();
      ctx.ellipse(108, -32, 18, 14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawSingleEye(ctx, 68, -58, s.blink, 7.5);

      ctx.fillStyle = "#431407";
      ctx.beginPath();
      ctx.arc(114, -34, 3.8, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 96, -24, 10);
    }
  },

  frog(ctx, isSil, s) {
    const body = pickCol(isSil, "#22c55e");
    const belly = pickCol(isSil, "#dcfce7");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Wide frog hind legs
    ctx.fillStyle = body;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 82, 72, 38, 26, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 26, 86, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(0, 44, 56, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tall popping eyes on top
    for (const dir of [-1, 1]) {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(dir * 46, -56, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(dir * 46, -56, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (!isSil) {
      drawEyes(ctx, -56, 46, s.blink, 9);
      drawCheeks(ctx, -10, 60);
      drawSmile(ctx, 0, -24, 36);
    }
  },

  rabbit(ctx, isSil, s) {
    const fur = pickCol(isSil, "#fff8f0");
    const inner = pickCol(isSil, "#fda4af");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Fluffy cotton tail peeking right
    ctx.fillStyle = pickCol(isSil, "#ffffff");
    ctx.beginPath();
    ctx.arc(72, 84, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tall bunny ears
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 32, -72);
      ctx.rotate(dir * (0.14 + Math.sin(s.t * 5 + dir) * 0.08));
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(0, -34, 22, 54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.ellipse(0, -32, 11, 34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 64, 62, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = "#ffe4e6";
      ctx.beginPath();
      ctx.ellipse(0, 72, 34, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Big rabbit feet
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(dir * 34, 118, 28, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -24, 72, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      drawEyes(ctx, -32, 28, s.blink, 8);
      drawCheeks(ctx, -12, 48);
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.ellipse(0, -16, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      drawWSmile(ctx, 0, -8, 12);
    }
  },

  bear(ctx, isSil, s) {
    const fur = pickCol(isSil, "#b45309");
    const muz = pickCol(isSil, "#fde68a");
    const sc = strokeCol(isSil);

    ctx.strokeStyle = sc;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    // Round bear ears
    for (const dir of [-1, 1]) {
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.arc(dir * 66, -86, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isSil) {
        ctx.fillStyle = muz;
        ctx.beginPath();
        ctx.arc(dir * 66, -86, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outstretched bear arms
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 68, 36);
      ctx.rotate(dir * (-0.4 + Math.sin(s.t * 4 + dir) * 0.14));
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(dir * 18, 10, 22, 34, dir * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Body
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, 62, 74, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = muz;
      ctx.beginPath();
      ctx.ellipse(0, 68, 44, 44, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = fur;
    ctx.beginPath();
    ctx.ellipse(0, -32, 86, 74, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = muz;
      ctx.beginPath();
      ctx.ellipse(0, -12, 34, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -42, 34, s.blink, 8);
      drawCheeks(ctx, -18, 56);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.ellipse(0, -18, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSmile(ctx, 0, -8, 12);
    }
  },
};
