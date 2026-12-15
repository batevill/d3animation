/**
 * 7 Citrus & Melon Fruit Painters (logical box [-160..160]).
 */
import {
  SIL_FILL,
  drawCitrusWheel,
  drawClippedShade,
  drawFace,
  drawGloss,
  drawStemAndLeaf,
  drawTeardropSeeds,
  pickCol,
  strokeCol,
} from "./shared.js";

export const CITRUS_MELONS_FRUITS = {
  orange(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#f97316");
    const shadeCol = pickCol(isSil, "#ea580c");
    const leafCol = pickCol(isSil, "#22c55e");
    const stemCol = pickCol(isSil, "#78350f");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    ctx.fillStyle = stemCol;
    ctx.beginPath();
    ctx.roundRect(-6, -126, 12, 36, 5);
    ctx.fill();
    ctx.stroke();

    for (const [dir, rot] of [[-1, -0.45], [1, 0.35]]) {
      ctx.save();
      ctx.translate(dir * 6, -108);
      ctx.rotate(rot + Math.sin(t * 2.8) * 0.04 * dir);
      ctx.fillStyle = leafCol;
      ctx.beginPath();
      ctx.ellipse(dir * 32, -8, 34, 15, dir * -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const trace = () => {
      ctx.beginPath();
      ctx.arc(0, 14, 106, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();

    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.32, 38, 78, 96, 62);
      ctx.fillStyle = "rgba(194, 65, 12, 0.32)";
      for (const [dx, dy] of [[-62, -26], [-72, 22], [68, -20], [58, 52], [-44, 72]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGloss(ctx, -44, -38, 22, 13, -0.6, 0.42);
    }

    trace();
    ctx.stroke();
    drawFace(ctx, 4, 32, isSil, blink, 8, 20, 14, 24);
  },

  mandarin(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#fb923c");
    const wedgeCol = pickCol(isSil, "#fde047");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemX: -18, stemY: -66, stemH: 28, leafX: -10, leafY: -88, leafRx: 36, leafRy: 12 });

    // Slightly squat/flattened mandarin globe
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(-18, 6, 94, 78, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!isSil) drawGloss(ctx, -58, -32, 20, 11, -0.4, 0.45);
    ctx.stroke();

    // Peeled citrus wedge sitting prominently right-bottom
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-0.35);
    const traceWedge = () => {
      ctx.beginPath();
      ctx.moveTo(-48, -14);
      ctx.bezierCurveTo(-24, 58, 30, 58, 52, -14);
      ctx.quadraticCurveTo(0, 6, -48, -14);
      ctx.closePath();
    };
    ctx.fillStyle = isSil ? SIL_FILL : wedgeCol;
    traceWedge();
    ctx.fill();
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    traceWedge();
    ctx.stroke();
    ctx.restore();

    drawFace(ctx, 0, 28, isSil, blink, 7.2, 14, 11, 18, -18);
  },

  lemon(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#fde047");
    const shadeCol = pickCol(isSil, "#eab308");
    const leafCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    ctx.save();
    ctx.translate(4, -74);
    ctx.rotate(-0.28 + Math.sin(t * 3) * 0.05);
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.ellipse(24, -12, 34, 15, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-126, 12);
      ctx.bezierCurveTo(-110, -12, -74, -76, 0, -76);
      ctx.bezierCurveTo(74, -76, 110, -12, 126, 12);
      ctx.bezierCurveTo(110, 36, 74, 98, 0, 98);
      ctx.bezierCurveTo(-74, 98, -110, 36, -126, 12);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.32, 20, 68, 108, 48);
      drawGloss(ctx, -40, -34, 28, 12, -0.22, 0.48);
    }
    trace();
    ctx.stroke();
    drawFace(ctx, 4, 30, isSil, blink, 7.5, 20, 12, 24);
  },

  lime(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#22c55e");
    const shadeCol = pickCol(isSil, "#15803d");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemX: -28, stemY: -78, stemH: 30, leafX: -18, leafY: -102, leafRx: 32, leafRy: 14, leafCol: "#16a34a" });

    // Back tilted pointed lime
    ctx.save();
    ctx.translate(-26, -4);
    ctx.rotate(-0.2);
    const traceLime = () => {
      ctx.beginPath();
      ctx.moveTo(-92, 0);
      ctx.bezierCurveTo(-76, -54, -22, -78, 0, -78);
      ctx.bezierCurveTo(22, -78, 76, -54, 92, 0);
      ctx.bezierCurveTo(76, 54, 22, 78, 0, 78);
      ctx.bezierCurveTo(-22, 78, -76, 54, -92, 0);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceLime();
    ctx.fill();
    if (!isSil) drawClippedShade(ctx, traceLime, shadeCol, 0.3, 18, 42, 78, 40);
    traceLime();
    ctx.stroke();
    ctx.restore();

    // Front wheel cut showing green radial segments
    drawCitrusWheel(ctx, 42, 42, 68, "#16a34a", "#ecfccb", "#4ade80", 8, isSil);
    drawFace(ctx, -18, 24, isSil, blink, 6.8, -6, 9.5, -2, -26);
  },

  grapefruit(ctx, isSil, { blink }) {
    const outerCol = pickCol(isSil, "#f97316");
    const st = strokeCol(isSil);

    // Back round sphere sticking left
    ctx.fillStyle = outerCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(-34, -18, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big prominent front citrus half wheel with pink-ruby segments
    drawCitrusWheel(ctx, 28, 28, 90, "#fb923c", "#fef3c7", "#fb7185", 8, isSil);
    drawFace(ctx, 22, 26, isSil, blink, 7, 36, 10.5, 38, 28);
  },

  watermelon(ctx, isSil, { blink }) {
    const rindCol = pickCol(isSil, "#16a34a");
    const pithCol = pickCol(isSil, "#bbf7d0");
    const fleshCol = pickCol(isSil, "#ef4444");
    const seedCol = pickCol(isSil, "#1e293b");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    const traceSlice = () => {
      ctx.beginPath();
      ctx.moveTo(0, -104);
      ctx.lineTo(122, 30);
      ctx.bezierCurveTo(66, 134, -66, 134, -122, 30);
      ctx.closePath();
    };
    ctx.fillStyle = rindCol;
    traceSlice();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = pithCol;
      ctx.beginPath();
      ctx.moveTo(0, -90);
      ctx.lineTo(104, 24);
      ctx.bezierCurveTo(54, 112, -54, 112, -104, 24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = fleshCol;
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.lineTo(92, 18);
      ctx.bezierCurveTo(46, 98, -46, 98, -92, 18);
      ctx.closePath();
      ctx.fill();

      drawTeardropSeeds(
        ctx,
        [[-52, 24, 0.35], [52, 24, -0.35], [-24, -18, 0.2], [24, -18, -0.2], [-24, 58, 0.15], [24, 58, -0.15]],
        seedCol,
        4.5,
        7.5
      );
      drawGloss(ctx, -18, -28, 10, 22, 0.55, 0.28);
    }

    drawFace(ctx, 8, 26, isSil, blink, 7, 22, 11, 24);
  },

  melon(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#facc15");
    const stripeCol = pickCol(isSil, "#84cc16");
    const sliceCol = pickCol(isSil, "#fef08a");
    const st = strokeCol(isSil);

    // Classic Uzbek golden torpedo melon (Mirzacho'l qovun) + front crescent slice
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(-6, -14, 116, 66, -0.06, 0, Math.PI * 2);
    ctx.fill();
    if (!isSil) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = stripeCol;
      ctx.lineWidth = 5;
      for (const ry of [-34, 0, 34]) {
        ctx.beginPath();
        ctx.ellipse(-6, -14 + ry * 0.45, 112, Math.max(10, Math.abs(ry)), -0.06, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      drawGloss(ctx, -46, -46, 36, 10, -0.1, 0.42);
    }
    ctx.beginPath();
    ctx.ellipse(-6, -14, 116, 66, -0.06, 0, Math.PI * 2);
    ctx.stroke();

    // Sweet crescent wedge resting below-front
    const traceSlice = () => {
      ctx.beginPath();
      ctx.moveTo(-78, 44);
      ctx.bezierCurveTo(-36, 126, 68, 126, 104, 38);
      ctx.quadraticCurveTo(16, 82, -78, 44);
      ctx.closePath();
    };
    ctx.fillStyle = isSil ? SIL_FILL : "#ca8a04";
    traceSlice();
    ctx.fill();
    ctx.stroke();
    if (!isSil) {
      ctx.fillStyle = sliceCol;
      ctx.beginPath();
      ctx.moveTo(-66, 46);
      ctx.bezierCurveTo(-28, 106, 56, 106, 88, 42);
      ctx.quadraticCurveTo(14, 78, -66, 46);
      ctx.closePath();
      ctx.fill();
    }

    drawFace(ctx, -18, 28, isSil, blink, 7, -4, 11, 0, -6);
  },
};
