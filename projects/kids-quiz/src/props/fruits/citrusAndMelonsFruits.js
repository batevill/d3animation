/**
 * 7 Citrus & Melon Fruit Painters (logical box [-160..160]).
 */
import {
  SIL_FILL,
  drawCitrusWheel,
  drawFace,
  drawGloss,
  drawStemAndLeaf,
  drawTeardropSeeds,
  drawVeinedLeaf,
  fillFruitGradient,
  strokeCol,
} from "./shared.js";

export const CITRUS_MELONS_FRUITS = {
  orange(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);

    // Dual arched pointed veined citrus leaves framing top twig
    drawVeinedLeaf(ctx, -6, -96, 72, 22, -2.72, isSil, "#22c55e", "#15803d", t, 1);
    drawVeinedLeaf(ctx, 6, -96, 72, 22, -0.38, isSil, "#22c55e", "#15803d", t, 1);

    // Short curved citrus twig
    ctx.strokeStyle = st;
    ctx.lineWidth = 4.8;
    ctx.lineJoin = "round";
    ctx.fillStyle = isSil ? SIL_FILL : "#78350f";
    ctx.beginPath();
    ctx.roundRect(-6, -124, 12, 36, 5);
    ctx.fill();
    ctx.stroke();

    // Slightly squat organic citrus globe with gentle top dimple shoulder
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -90);
      ctx.bezierCurveTo(64, -92, 110, -44, 110, 14);
      ctx.bezierCurveTo(110, 76, 62, 120, 0, 120);
      ctx.bezierCurveTo(-62, 120, -110, 76, -110, 14);
      ctx.bezierCurveTo(-110, -44, -64, -92, 0, -90);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#f97316", "#fed7aa", "#f97316", "#c2410c", -42, -32, 148);

    if (!isSil) {
      // Tiny green citrus calyx star under stem + citrus peel pore texture
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.ellipse(0, -86, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(154, 52, 18, 0.30)";
      for (const [dx, dy, dr] of [
        [-64, -26, 3.8], [-76, 12, 4.2], [-66, 46, 3.6],
        [68, -22, 4.0], [74, 18, 3.8], [62, 54, 4.2],
        [-38, 78, 3.6], [36, 80, 3.6],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGloss(ctx, -48, -36, 22, 13, -0.58, 0.45);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 8, 32, isSil, blink, 8, 24, 14, 28);
  },

  mandarin(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemX: -18, stemY: -66, stemH: 28, leafX: -10, leafY: -86, leafRx: 34, leafRy: 12 });

    // Squat/flattened mandarin globe
    const traceOrb = () => {
      ctx.beginPath();
      ctx.ellipse(-18, 6, 94, 78, 0, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, traceOrb, isSil, "#fb923c", "#fed7aa", "#fb923c", "#ea580c", -52, -28, 124);
    if (!isSil) drawGloss(ctx, -58, -32, 20, 11, -0.4, 0.46);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceOrb();
    ctx.stroke();

    // Peeled citrus wedge showing creamy pith & segmented orange pulp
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
    ctx.fillStyle = isSil ? SIL_FILL : "#ea580c";
    traceWedge();
    ctx.fill();
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    traceWedge();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.moveTo(-42, -10);
      ctx.bezierCurveTo(-20, 46, 26, 46, 46, -10);
      ctx.quadraticCurveTo(0, 8, -42, -10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.moveTo(-36, -8);
      ctx.bezierCurveTo(-16, 38, 22, 38, 40, -8);
      ctx.quadraticCurveTo(0, 8, -36, -8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 2.4;
      for (const sx of [-16, 2, 20]) {
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(sx, 28);
        ctx.stroke();
      }
    }
    ctx.restore();

    drawFace(ctx, 0, 28, isSil, blink, 7.2, 14, 11, 18, -18);
  },

  lemon(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawVeinedLeaf(ctx, 4, -74, 68, 20, -0.35, isSil, "#22c55e", "#15803d", t, 1);

    // Classic lemon with rounded polar citrus knobs
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-124, 12);
      ctx.bezierCurveTo(-124, -12, -96, -14, -78, -44);
      ctx.bezierCurveTo(-48, -78, 48, -78, 78, -44);
      ctx.bezierCurveTo(96, -14, 124, -12, 124, 12);
      ctx.bezierCurveTo(124, 36, 96, 38, 78, 66);
      ctx.bezierCurveTo(48, 98, -48, 98, -78, 66);
      ctx.bezierCurveTo(-96, 38, -124, 36, -124, 12);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#fde047", "#fef9c3", "#fde047", "#ca8a04", -36, -24, 144);
    if (!isSil) {
      ctx.fillStyle = "rgba(202, 138, 4, 0.28)";
      for (const [dx, dy] of [[-78, 12], [-66, 34], [76, 18], [64, 42]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      drawGloss(ctx, -40, -34, 28, 12, -0.22, 0.5);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 4, 30, isSil, blink, 7.5, 20, 12, 24);
  },

  lime(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemX: -28, stemY: -78, stemH: 30, leafX: -18, leafY: -100, leafRx: 32, leafRy: 14, leafCol: "#16a34a" });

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
    fillFruitGradient(ctx, traceLime, isSil, "#22c55e", "#86efac", "#22c55e", "#15803d", -32, -24, 112);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceLime();
    ctx.stroke();
    ctx.restore();

    drawCitrusWheel(ctx, 42, 42, 68, "#16a34a", "#ecfccb", "#4ade80", 8, isSil);
    drawFace(ctx, -18, 24, isSil, blink, 6.8, -6, 9.5, -2, -26);
  },

  grapefruit(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);
    const traceOrb = () => {
      ctx.beginPath();
      ctx.arc(-34, -18, 86, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, traceOrb, isSil, "#f97316", "#fdba74", "#f97316", "#ea580c", -64, -52, 118);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceOrb();
    ctx.stroke();

    drawCitrusWheel(ctx, 28, 28, 90, "#fb923c", "#fef3c7", "#fb7185", 8, isSil);
    drawFace(ctx, 22, 26, isSil, blink, 7, 36, 10.5, 38, 28);
  },

  watermelon(ctx, isSil, { blink }) {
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
    ctx.fillStyle = isSil ? SIL_FILL : "#16a34a";
    traceSlice();
    ctx.fill();

    if (!isSil) {
      // Iconic darker green watermelon rind stripes along bottom outer peel
      ctx.save();
      traceSlice();
      ctx.clip();
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 7;
      for (const sx of [-78, -42, 0, 42, 78]) {
        ctx.beginPath();
        ctx.moveTo(sx, 78);
        ctx.lineTo(sx * 1.15, 132);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#dcfce7";
      ctx.beginPath();
      ctx.moveTo(0, -90);
      ctx.lineTo(104, 24);
      ctx.bezierCurveTo(54, 112, -54, 112, -104, 24);
      ctx.closePath();
      ctx.fill();

      const fleshGrad = ctx.createRadialGradient(-20, -20, 10, 0, 20, 118);
      fleshGrad.addColorStop(0, "#fb7185");
      fleshGrad.addColorStop(0.55, "#ef4444");
      fleshGrad.addColorStop(1, "#dc2626");
      ctx.fillStyle = fleshGrad;
      ctx.beginPath();
      ctx.moveTo(0, -80);
      ctx.lineTo(92, 18);
      ctx.bezierCurveTo(46, 98, -46, 98, -92, 18);
      ctx.closePath();
      ctx.fill();

      drawTeardropSeeds(
        ctx,
        [[-52, 24, 0.35], [52, 24, -0.35], [-24, -18, 0.2], [24, -18, -0.2], [-24, 58, 0.15], [24, 58, -0.15]],
        "#1e293b",
        4.5,
        7.5
      );
      drawGloss(ctx, -18, -28, 10, 22, 0.55, 0.32);
    }

    traceSlice();
    ctx.stroke();
    drawFace(ctx, 8, 26, isSil, blink, 7, 22, 11, 24);
  },

  melon(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;

    const traceMelon = () => {
      ctx.beginPath();
      ctx.ellipse(-6, -14, 116, 66, -0.06, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, traceMelon, isSil, "#facc15", "#fef08a", "#facc15", "#ca8a04", -48, -42, 140);
    if (!isSil) {
      ctx.save();
      traceMelon();
      ctx.clip();
      ctx.strokeStyle = "#84cc16";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      for (const arcOff of [-44, -22, 24, 46]) {
        ctx.beginPath();
        ctx.moveTo(-120, -6);
        ctx.quadraticCurveTo(-6, -14 + arcOff * 1.45, 110, -22);
        ctx.stroke();
      }
      ctx.restore();
      drawGloss(ctx, -46, -46, 36, 10, -0.1, 0.44);
    }
    traceMelon();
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
      ctx.fillStyle = "#fef9c3";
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
