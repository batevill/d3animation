/**
 * 11 Orchard, Stone & Pome Fruit Painters (logical box [-160..160]).
 */
import {
  OUTLINE,
  SIL_FILL,
  drawFace,
  drawGloss,
  drawStemAndLeaf,
  drawVeinedLeaf,
  fillFruitGradient,
  pickCol,
  strokeCol,
} from "./shared.js";

export const ORCHARD_FRUITS = {
  apple(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemY: -86, stemH: 46, leafX: 12, leafY: -108, leafCol: "#22c55e" });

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
    fillFruitGradient(ctx, trace, isSil, "#ef4444", "#ff758f", "#ef4444", "#b91c1c", -44, -36, 152);
    if (!isSil) {
      // Soft top stem dimple crease
      ctx.strokeStyle = "#991b1b";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-22, -74);
      ctx.quadraticCurveTo(0, -64, 22, -74);
      ctx.stroke();
      drawGloss(ctx, -62, -34, 16, 36, 0.36, 0.44);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 4, 34, isSil, blink, 8, 20, 13, 24);
  },

  pear(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemY: -92, stemH: 40, leafX: 10, leafY: -112 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -94);
      ctx.bezierCurveTo(46, -94, 52, -32, 68, -2);
      ctx.bezierCurveTo(96, 40, 102, 122, 0, 124);
      ctx.bezierCurveTo(-102, 122, -96, 40, -68, -2);
      ctx.bezierCurveTo(-52, -32, -46, -94, 0, -94);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#84cc16", "#d9f99d", "#84cc16", "#4d7c0f", -36, -12, 148);
    if (!isSil) {
      drawGloss(ctx, -40, 10, 14, 34, 0.25, 0.42);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 26, 30, isSil, blink, 7.5, 40, 12, 44);
  },

  apricot(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemX: -24, stemY: -78, stemH: 36, leafX: -22, leafY: -100, leafDir: -1, leafRot: 0.28, leafRx: 32, leafRy: 11 });

    // Back whole apricot with stone-fruit cleft shoulder
    const traceWhole = () => {
      ctx.beginPath();
      ctx.moveTo(-26, -72);
      ctx.bezierCurveTo(22, -92, 62, -46, 54, 18);
      ctx.bezierCurveTo(46, 78, 6, 102, -26, 100);
      ctx.bezierCurveTo(-68, 100, -104, 68, -106, 10);
      ctx.bezierCurveTo(-108, -48, -64, -90, -26, -72);
      ctx.closePath();
    };
    fillFruitGradient(ctx, traceWhole, isSil, "#fb923c", "#fed7aa", "#fb923c", "#ea580c", -56, -24, 130);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceWhole();
    ctx.stroke();

    // Front open halved apricot revealing signature stone pit
    const traceHalf = () => {
      ctx.beginPath();
      ctx.ellipse(46, 34, 64, 74, -0.15, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, traceHalf, isSil, "#fb923c", "#fdba74", "#fb923c", "#c2410c", 18, 6, 110);
    ctx.strokeStyle = st;
    traceHalf();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.ellipse(46, 34, 52, 62, -0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#92400e";
      ctx.beginPath();
      ctx.ellipse(46, 38, 22, 28, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle almond-pit ribs + shine
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(46, 16);
      ctx.quadraticCurveTo(38, 38, 46, 58);
      ctx.stroke();
      drawGloss(ctx, 40, 26, 6, 10, -0.2, 0.35);
      drawGloss(ctx, -64, -22, 12, 24, 0.35, 0.4);
    }

    drawFace(ctx, 4, 24, isSil, blink, 7, 18, 10, 22, -32);
  },

  peach(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);

    // Big signature drooping pointed peach leaf sweeping down-left
    drawVeinedLeaf(ctx, -6, -86, 84, 22, 2.42, isSil, "#16a34a", "#14532d", t, 1);
    drawStemAndLeaf(ctx, isSil, t, { stemX: 4, stemY: -80, stemH: 36, leafX: 12, leafY: -102, leafRx: 28, leafRy: 12, leafCol: "#22c55e" });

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
    fillFruitGradient(ctx, trace, isSil, "#fb7185", "#fde047", "#fb7185", "#e11d48", -48, 24, 146);

    if (!isSil) {
      // Cleft crease line
      ctx.strokeStyle = "#9f1239";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.quadraticCurveTo(22, -26, 12, 8);
      ctx.stroke();
      drawGloss(ctx, -56, -24, 14, 28, 0.35, 0.42);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 14, 30, isSil, blink, 7.5, 28, 11, 32);
  },

  plum(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    ctx.save();
    ctx.rotate(0.14);
    drawStemAndLeaf(ctx, isSil, t, { stemX: 0, stemY: -94, stemH: 38, leafX: 10, leafY: -114, leafRx: 30, leafRy: 14 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -90);
      ctx.bezierCurveTo(64, -92, 92, -32, 86, 26);
      ctx.bezierCurveTo(80, 96, 38, 122, 0, 122);
      ctx.bezierCurveTo(-38, 122, -80, 96, -86, 26);
      ctx.bezierCurveTo(-92, -32, -64, -92, 0, -90);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#7e22ce", "#c084fc", "#7e22ce", "#4c1d95", -38, -26, 138);

    if (!isSil) {
      ctx.strokeStyle = "#3b0764";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -88);
      ctx.quadraticCurveTo(-18, 14, 0, 116);
      ctx.stroke();
      drawGloss(ctx, -44, -28, 14, 34, 0.25, 0.44);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 12, 28, isSil, blink, 7.2, 26, 11, 30);
    ctx.restore();
  },

  cherry(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    const stemCol = pickCol(isSil, "#15803d");

    // Sculpted juicy heart-cherry body with subtle top stem cleft dimple
    const traceCherry = () => {
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.bezierCurveTo(42, -52, 88, -14, 84, 44);
      ctx.bezierCurveTo(80, 102, 34, 128, 0, 128);
      ctx.bezierCurveTo(-34, 128, -80, 102, -84, 44);
      ctx.bezierCurveTo(-88, -14, -42, -52, 0, -34);
      ctx.closePath();
    };

    fillFruitGradient(ctx, traceCherry, isSil, "#e11d48", "#fb7185", "#e11d48", "#9f1239", -32, 6, 116);

    if (!isSil) {
      // Subtle cleft crease around stem socket & twin glossy cherry shine
      ctx.strokeStyle = "#881337";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-20, -28);
      ctx.quadraticCurveTo(0, -20, 20, -28);
      ctx.stroke();
      drawGloss(ctx, -40, 10, 14, 24, 0.35, 0.48);
      drawGloss(ctx, -28, -14, 7, 7, 0, 0.55);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";
    traceCherry();
    ctx.stroke();

    // Graceful arched cherry stem emerging from cleft with knobbed tip
    ctx.lineCap = "round";
    const drawTwig = (w, c) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.quadraticCurveTo(8, -94, 42, -124);
      ctx.stroke();
    };
    if (!isSil) drawTwig(14, OUTLINE);
    drawTwig(isSil ? 11 : 7, stemCol);

    // Small twig tip knob
    ctx.fillStyle = stemCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(44, -125, 7, 4.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Graceful pointed cherry leaf drooping naturally to the right
    drawVeinedLeaf(ctx, 26, -104, 68, 22, 0.38, isSil, "#22c55e", "#15803d", t, 1);

    drawFace(ctx, 38, 26, isSil, blink, 7.2, 52, 11, 56);
  },

  quince(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemX: -10, stemY: -88, stemH: 38, leafX: 8, leafY: -108, leafRx: 36, leafRy: 15 });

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
    fillFruitGradient(ctx, trace, isSil, "#eab308", "#fef08a", "#eab308", "#a16207", -36, -18, 146);
    if (!isSil) {
      drawGloss(ctx, -46, -12, 14, 32, 0.3, 0.44);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 20, 30, isSil, blink, 7.5, 36, 12, 40);
  },

  pomegranate(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-34, -76);
      ctx.quadraticCurveTo(-42, -104, -40, -124);
      ctx.lineTo(-14, -98);
      ctx.lineTo(0, -130);
      ctx.lineTo(14, -98);
      ctx.lineTo(40, -124);
      ctx.quadraticCurveTo(42, -104, 34, -76);
      ctx.bezierCurveTo(96, -54, 112, 12, 92, 68);
      ctx.bezierCurveTo(68, 122, -68, 122, -92, 68);
      ctx.bezierCurveTo(-112, 12, -96, -54, -34, -76);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#dc2626", "#f87171", "#dc2626", "#7f1d1d", -40, -24, 148);

    if (!isSil) {
      // Cute cracked ruby aril pocket on lower-left (unmistakably pomegranate!)
      ctx.fillStyle = "#fef3c7";
      ctx.strokeStyle = "#991b1b";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-72, 44);
      ctx.quadraticCurveTo(-48, 36, -34, 62);
      ctx.quadraticCurveTo(-46, 94, -74, 82);
      ctx.quadraticCurveTo(-84, 64, -72, 44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (const [ax, ay] of [[-62, 56], [-48, 56], [-64, 72], [-50, 74], [-40, 64]]) {
        ctx.fillStyle = "#be123c";
        ctx.beginPath();
        ctx.arc(ax, ay, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath();
        ctx.arc(ax - 1.5, ay - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGloss(ctx, -48, -28, 16, 30, 0.35, 0.4);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 6, 30, isSil, blink, 7.5, 22, 12, 26);
  },

  fig(ctx, isSil, { blink }) {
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
    fillFruitGradient(ctx, traceWhole, isSil, "#9333ea", "#c084fc", "#9333ea", "#581c87", -54, -22, 130);
    if (!isSil) {
      ctx.save();
      traceWhole();
      ctx.clip();
      ctx.strokeStyle = "rgba(243, 232, 255, 0.25)";
      ctx.lineWidth = 4;
      for (const sx of [-60, -40, -18]) {
        ctx.beginPath();
        ctx.moveTo(-34, -98);
        ctx.quadraticCurveTo(sx, 20, sx + 4, 106);
        ctx.stroke();
      }
      ctx.restore();
      drawGloss(ctx, -64, 6, 10, 24, 0.25, 0.4);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceWhole();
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
    ctx.fillStyle = isSil ? SIL_FILL : "#7e22ce";
    traceHalf();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(46, 44, 48, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      const pinkGrad = ctx.createRadialGradient(36, 30, 6, 46, 48, 48);
      pinkGrad.addColorStop(0, "#fda4af");
      pinkGrad.addColorStop(1, "#e11d48");
      ctx.fillStyle = pinkGrad;
      ctx.beginPath();
      ctx.ellipse(46, 48, 36, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      for (const [sx, sy] of [[32, 74], [46, 82], [60, 74], [38, 18], [54, 18]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawFace(ctx, 42, 18, isSil, blink, 6, 54, 9, 56, 46);
  },

  persimmon(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);
    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 22, 114, 92, 0, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, trace, isSil, "#f97316", "#fdba74", "#f97316", "#c2410c", -44, -20, 148);
    if (!isSil) {
      drawGloss(ctx, -56, -24, 20, 14, -0.45, 0.44);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();

    // Signature 4-lobed star calyx hat + curved woody stem
    ctx.fillStyle = pickCol(isSil, "#78350f");
    ctx.beginPath();
    ctx.roundRect(-7, -112, 14, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pickCol(isSil, "#15803d");
    ctx.beginPath();
    ctx.moveTo(-78, -54);
    ctx.bezierCurveTo(-48, -86, -18, -82, 0, -74);
    ctx.bezierCurveTo(18, -82, 48, -86, 78, -54);
    ctx.quadraticCurveTo(44, -28, 28, -46);
    ctx.quadraticCurveTo(10, -24, 0, -44);
    ctx.quadraticCurveTo(-10, -24, -28, -46);
    ctx.quadraticCurveTo(-44, -28, -78, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 18, 32, isSil, blink, 8, 34, 12, 38);
  },

  date_fruit(ctx, isSil, { blink }) {
    const stemCol = pickCol(isSil, "#eab308");
    const st = strokeCol(isSil);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Smooth arching golden date palm stalk
    const drawStalk = (w, c) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(-64, -104);
      ctx.bezierCurveTo(-10, -126, 48, -98, 64, -36);
      ctx.moveTo(-42, -104);
      ctx.quadraticCurveTo(-56, -68, -60, -20);
      ctx.moveTo(-8, -108);
      ctx.quadraticCurveTo(-2, -70, -2, -26);
      ctx.stroke();
    };
    if (!isSil) drawStalk(14, OUTLINE);
    drawStalk(isSil ? 11 : 7, stemCol);

    const dates = [
      [-60, 26, -0.16, 27, 50],
      [62, 12, 0.16, 27, 48],
      [-2, 38, 0, 38, 64],
    ];
    for (const [dx, dy, rot, rx, ry] of dates) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(rot);
      const traceDate = () => {
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.bezierCurveTo(rx * 1.15, -ry * 0.65, rx * 1.08, ry * 0.72, 0, ry);
        ctx.bezierCurveTo(-rx * 1.08, ry * 0.72, -rx * 1.15, -ry * 0.65, 0, -ry);
        ctx.closePath();
      };
      fillFruitGradient(ctx, traceDate, isSil, "#b45309", "#f59e0b", "#b45309", "#78350f", -rx * 0.35, -ry * 0.3, ry * 1.3);
      ctx.strokeStyle = st;
      ctx.lineWidth = 5.2;
      traceDate();
      ctx.stroke();

      // Tiny top date calyx cap
      ctx.fillStyle = pickCol(isSil, "#eab308");
      ctx.beginPath();
      ctx.ellipse(0, -ry + 3, rx * 0.36, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isSil) {
        drawGloss(ctx, -rx * 0.38, -ry * 0.32, rx * 0.22, ry * 0.32, 0.12, 0.44);
      }
      ctx.restore();
    }
    drawFace(ctx, 34, 18, isSil, blink, 6.2, 48, 9.5, 50, -2);
  },
};
