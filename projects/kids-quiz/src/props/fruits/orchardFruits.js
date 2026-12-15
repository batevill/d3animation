/**
 * 11 Orchard, Stone & Pome Fruit Painters (logical box [-160..160]).
 */
import {
  OUTLINE,
  drawClippedShade,
  drawFace,
  drawGloss,
  drawStemAndLeaf,
  pickCol,
  strokeCol,
} from "./shared.js";

export const ORCHARD_FRUITS = {
  apple(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#ef4444");
    const shadeCol = pickCol(isSil, "#dc2626");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemY: -86, stemH: 46, leafX: 10, leafY: -112 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -82);
      ctx.bezierCurveTo(64, -108, 126, -54, 116, 22);
      ctx.bezierCurveTo(108, 94, 54, 132, 16, 122);
      ctx.quadraticCurveTo(0, 116, -16, 122);
      ctx.bezierCurveTo(-54, 132, -108, 94, -116, 22);
      ctx.bezierCurveTo(-126, -54, -64, -108, 0, -82);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.36, 42, 82, 108, 70);
      drawGloss(ctx, -62, -34, 16, 36, 0.36, 0.42);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 4, 34, isSil, blink, 8, 20, 13, 24);
  },

  pear(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#84cc16");
    const shadeCol = pickCol(isSil, "#65a30d");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemY: -92, stemH: 40, leafX: 8, leafY: -114 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -94);
      ctx.bezierCurveTo(46, -94, 52, -32, 68, -2);
      ctx.bezierCurveTo(96, 40, 102, 122, 0, 124);
      ctx.bezierCurveTo(-102, 122, -96, 40, -68, -2);
      ctx.bezierCurveTo(-52, -32, -46, -94, 0, -94);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.34, 42, 82, 92, 64);
      drawGloss(ctx, -40, 10, 14, 34, 0.25, 0.4);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 26, 30, isSil, blink, 7.5, 40, 12, 44);
  },

  apricot(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#fb923c");
    const innerCol = pickCol(isSil, "#fde047");
    const pitCol = pickCol(isSil, "#78350f");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemX: -22, stemY: -78, stemH: 36, leafX: -14, leafY: -102, leafDir: -1, leafRot: 0.4, leafRx: 34, leafRy: 11 });

    // Back whole apricot
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(-26, 8, 80, 92, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front open halved apricot revealing signature stone pit
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.ellipse(46, 34, 66, 76, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = innerCol;
      ctx.beginPath();
      ctx.ellipse(46, 34, 54, 64, -0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pitCol;
      ctx.beginPath();
      ctx.ellipse(46, 38, 22, 28, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGloss(ctx, 40, 26, 6, 10, -0.2, 0.35);
      drawGloss(ctx, -64, -26, 12, 24, 0.35, 0.38);
    }

    drawFace(ctx, 2, 24, isSil, blink, 7, 16, 10, 20, -34);
  },

  peach(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#fb7185");
    const blushCol = pickCol(isSil, "#facc15");
    const leafCol = pickCol(isSil, "#16a34a");
    const st = strokeCol(isSil);

    // Big signature drooping peach leaf sweeping down-left
    ctx.save();
    ctx.translate(-8, -86);
    ctx.rotate(0.65 + Math.sin(t * 2.8) * 0.05);
    ctx.fillStyle = leafCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(-46, -8, 48, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawStemAndLeaf(ctx, isSil, t, { stemX: 4, stemY: -80, stemH: 36, leafX: 14, leafY: -104, leafRx: 28, leafRy: 12, leafCol });

    // Pointed bottom cleft peach silhouette
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.bezierCurveTo(64, -104, 120, -36, 104, 34);
      ctx.bezierCurveTo(86, 98, 24, 122, 0, 126);
      ctx.bezierCurveTo(-24, 122, -86, 98, -104, 34);
      ctx.bezierCurveTo(-120, -36, -64, -104, 0, -68);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();

    if (!isSil) {
      ctx.save();
      trace();
      ctx.clip();
      ctx.fillStyle = blushCol;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(-34, 62, 76, 62, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cleft crease line
      ctx.strokeStyle = "#9f1239";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.quadraticCurveTo(22, -26, 12, 8);
      ctx.stroke();
      drawGloss(ctx, -56, -24, 14, 28, 0.35, 0.4);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 14, 30, isSil, blink, 7.5, 28, 11, 32);
  },

  plum(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#7e22ce");
    const shadeCol = pickCol(isSil, "#581c87");
    const st = strokeCol(isSil);

    ctx.save();
    ctx.rotate(0.14);
    drawStemAndLeaf(ctx, isSil, t, { stemX: 0, stemY: -94, stemH: 38, leafX: 12, leafY: -116, leafRx: 30, leafRy: 14 });

    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 14, 86, 108, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();

    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.42, 34, 64, 72, 78);
      ctx.strokeStyle = "#3b0764";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -90);
      ctx.quadraticCurveTo(-18, 14, 0, 116);
      ctx.stroke();
      drawGloss(ctx, -44, -30, 14, 34, 0.25, 0.42);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 12, 28, isSil, blink, 7.2, 26, 11, 30);
    ctx.restore();
  },

  cherry(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#e11d48");
    const shadeCol = pickCol(isSil, "#be123c");
    const stemCol = pickCol(isSil, "#15803d");
    const leafCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!isSil) {
      ctx.lineWidth = 17;
      ctx.strokeStyle = OUTLINE;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(6, -104, 54, -124);
      ctx.stroke();
    }
    ctx.lineWidth = isSil ? 14 : 8;
    ctx.strokeStyle = stemCol;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(6, -104, 54, -124);
    ctx.stroke();

    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.save();
    ctx.translate(48, -118);
    ctx.rotate(-0.2 + Math.sin(t * 3.1) * 0.06);
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.ellipse(-28, 4, 34, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const trace = () => {
      ctx.beginPath();
      ctx.arc(0, 44, 82, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.35, 28, 92, 74, 52);
      drawGloss(ctx, -32, 6, 16, 10, -0.6, 0.5);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 38, 26, isSil, blink, 7, 52, 11, 56);
  },

  quince(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#eab308");
    const shadeCol = pickCol(isSil, "#ca8a04");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemX: -12, stemY: -88, stemH: 38, leafX: 6, leafY: -112, leafRx: 38, leafRy: 16 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -90);
      ctx.bezierCurveTo(46, -92, 68, -42, 86, -6);
      ctx.bezierCurveTo(116, 48, 92, 118, 36, 122);
      ctx.quadraticCurveTo(0, 108, -36, 122);
      ctx.bezierCurveTo(-92, 118, -116, 48, -86, -6);
      ctx.bezierCurveTo(-68, -42, -46, -92, 0, -90);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.34, 42, 74, 88, 62);
      drawGloss(ctx, -46, -12, 14, 32, 0.3, 0.42);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 20, 30, isSil, blink, 7.5, 36, 12, 40);
  },

  pomegranate(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#dc2626");
    const shadeCol = pickCol(isSil, "#991b1b");
    const seedCol = pickCol(isSil, "#fda4af");
    const st = strokeCol(isSil);

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-36, -78);
      ctx.lineTo(-42, -122);
      ctx.lineTo(-14, -98);
      ctx.lineTo(0, -128);
      ctx.lineTo(14, -98);
      ctx.lineTo(42, -122);
      ctx.lineTo(36, -78);
      ctx.bezierCurveTo(96, -54, 112, 12, 92, 68);
      ctx.bezierCurveTo(68, 122, -68, 122, -92, 68);
      ctx.bezierCurveTo(-112, 12, -96, -54, -36, -78);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.36, 38, 76, 92, 64);
      ctx.fillStyle = seedCol;
      ctx.beginPath();
      ctx.arc(-52, 62, 6, 0, Math.PI * 2);
      ctx.arc(-40, 74, 5, 0, Math.PI * 2);
      ctx.fill();
      drawGloss(ctx, -48, -28, 16, 30, 0.35, 0.38);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 10, 30, isSil, blink, 7.5, 26, 12, 30);
  },

  fig(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#9333ea");
    const pinkCol = pickCol(isSil, "#fb7185");
    const pithCol = pickCol(isSil, "#fef3c7");
    const st = strokeCol(isSil);

    // Whole fig teardrop on left
    const traceWhole = () => {
      ctx.beginPath();
      ctx.moveTo(-34, -108);
      ctx.quadraticCurveTo(-16, -86, 4, -54);
      ctx.bezierCurveTo(38, -2, 34, 96, -34, 108);
      ctx.bezierCurveTo(-102, 96, -106, -2, -72, -54);
      ctx.quadraticCurveTo(-52, -86, -34, -108);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceWhole();
    ctx.fill();
    ctx.stroke();

    // Halved open fig on right showing pink seedy interior
    const traceHalf = () => {
      ctx.beginPath();
      ctx.moveTo(46, -86);
      ctx.bezierCurveTo(68, -42, 114, -4, 110, 56);
      ctx.bezierCurveTo(106, 104, 72, 122, 46, 122);
      ctx.bezierCurveTo(20, 122, -14, 104, -18, 56);
      ctx.bezierCurveTo(-22, -4, 24, -42, 46, -86);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    traceHalf();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = pithCol;
      ctx.beginPath();
      ctx.ellipse(46, 44, 48, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pinkCol;
      ctx.beginPath();
      ctx.ellipse(46, 48, 36, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      for (const [sx, sy] of [[32, 74], [46, 82], [60, 74], [38, 18], [54, 18]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGloss(ctx, -64, 6, 10, 24, 0.25, 0.36);
    }

    drawFace(ctx, 42, 18, isSil, blink, 6, 54, 9, 56, 46);
  },

  persimmon(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#f97316");
    const shadeCol = pickCol(isSil, "#ea580c");
    const leafCol = pickCol(isSil, "#15803d");
    const st = strokeCol(isSil);

    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 22, 114, 92, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.35, 36, 76, 102, 56);
      drawGloss(ctx, -56, -24, 20, 14, -0.45, 0.42);
    }
    trace();
    ctx.stroke();

    // Signature 4-lobed star calyx hat + curly stem
    ctx.fillStyle = pickCol(isSil, "#78350f");
    ctx.beginPath();
    ctx.roundRect(-7, -112, 14, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-78, -54);
    ctx.quadraticCurveTo(-24, -84, 0, -76);
    ctx.quadraticCurveTo(24, -84, 78, -54);
    ctx.quadraticCurveTo(42, -30, 32, -46);
    ctx.quadraticCurveTo(0, -18, 0, -48);
    ctx.quadraticCurveTo(0, -18, -32, -46);
    ctx.quadraticCurveTo(-42, -30, -78, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 18, 32, isSil, blink, 8, 34, 12, 38);
  },

  date_fruit(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#b45309");
    const shadeCol = pickCol(isSil, "#78350f");
    const stemCol = pickCol(isSil, "#eab308");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";

    // Arching golden date stalk
    const drawStalk = (w, c) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(-64, -104);
      ctx.quadraticCurveTo(24, -124, 64, -44);
      ctx.moveTo(-14, -106);
      ctx.lineTo(-14, -40);
      ctx.moveTo(-48, -102);
      ctx.lineTo(-54, -22);
      ctx.stroke();
    };
    if (!isSil) drawStalk(14, OUTLINE);
    drawStalk(isSil ? 12 : 7, stemCol);

    const dates = [
      [-60, 26, -0.15, 28, 52],
      [62, 12, 0.15, 28, 50],
      [-2, 38, 0, 38, 66],
    ];
    for (const [dx, dy, rot, rx, ry] of dates) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(rot);
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = st;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!isSil) {
        ctx.fillStyle = shadeCol;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(rx * 0.3, ry * 0.3, rx * 0.65, ry * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        drawGloss(ctx, -rx * 0.4, -ry * 0.35, rx * 0.22, ry * 0.34, 0.1, 0.42);
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawFace(ctx, 34, 18, isSil, blink, 6.2, 48, 9.5, 50, -2);
  },
};
