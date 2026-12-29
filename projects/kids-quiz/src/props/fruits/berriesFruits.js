/**
 * 6 Berries & Vine Fruit Painters (logical box [-160..160]).
 */
import {
  SIL_FILL,
  drawDrupeCluster,
  drawFace,
  drawGloss,
  drawTeardropSeeds,
  drawVeinedLeaf,
  fillFruitGradient,
  pickCol,
  strokeCol,
} from "./shared.js";

export const BERRIES_FRUITS = {
  strawberry(ctx, isSil, { blink }) {
    const leafCol = pickCol(isSil, "#22c55e");
    const seedCol = pickCol(isSil, "#fde047");
    const st = strokeCol(isSil);

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -84);
      ctx.bezierCurveTo(96, -88, 120, -14, 88, 56);
      ctx.bezierCurveTo(62, 114, 22, 132, 0, 132);
      ctx.bezierCurveTo(-22, 132, -62, 114, -88, 56);
      ctx.bezierCurveTo(-120, -14, -96, -88, 0, -84);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#f43f5e", "#fda4af", "#f43f5e", "#be123c", -36, -24, 152);

    if (!isSil) {
      drawTeardropSeeds(
        ctx,
        [[-54, -22, 0.15], [54, -22, -0.15], [-64, 26, 0.2], [64, 26, -0.2], [-36, 72, 0.12], [36, 72, -0.12], [0, 96, 0]],
        seedCol,
        4.6,
        7.5
      );
      drawGloss(ctx, -56, -34, 12, 26, 0.32, 0.42);
    }

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();

    // Lush curved calyx crown + short top stem
    ctx.fillStyle = pickCol(isSil, "#15803d");
    ctx.beginPath();
    ctx.roundRect(-7, -124, 14, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-76, -78);
    ctx.quadraticCurveTo(-48, -116, -16, -86);
    ctx.quadraticCurveTo(0, -116, 16, -86);
    ctx.quadraticCurveTo(48, -116, 76, -78);
    ctx.quadraticCurveTo(36, -48, 0, -64);
    ctx.quadraticCurveTo(-36, -48, -76, -78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 10, 28, isSil, blink, 7.5, 24, 11, 28);
  },

  grapes(ctx, isSil, { t, blink }) {
    const stemCol = pickCol(isSil, "#78350f");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.fillStyle = stemCol;
    ctx.beginPath();
    ctx.roundRect(-8, -134, 16, 48, 6);
    ctx.fill();
    ctx.stroke();

    // Curly vine tendril
    ctx.beginPath();
    ctx.moveTo(-8, -112);
    ctx.bezierCurveTo(-44, -134, -56, -92, -32, -88);
    ctx.stroke();

    drawVeinedLeaf(ctx, 6, -104, 68, 22, -0.35, isSil, "#22c55e", "#15803d", t, 1);

    // Solid inner cluster backing prevents any silhouette gaps
    ctx.fillStyle = isSil ? SIL_FILL : "#7e22ce";
    ctx.beginPath();
    ctx.moveTo(-48, -50);
    ctx.lineTo(48, -50);
    ctx.lineTo(58, 0);
    ctx.lineTo(0, 114);
    ctx.lineTo(-58, 0);
    ctx.closePath();
    ctx.fill();

    const coords = [
      [-48, -50], [0, -54], [48, -50],
      [-58, -8], [58, -8], [-24, -12], [24, -12],
      [-40, 34], [40, 34], [0, 38],
      [-20, 78], [20, 78],
      [0, 112],
    ];
    drawDrupeCluster(ctx, coords, 27, "#c084fc", isSil, 0.45, "#7e22ce");

    // Soft smooth center berry crest without bulging over neighbors
    ctx.fillStyle = isSil ? SIL_FILL : "#a855f7";
    ctx.strokeStyle = st;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 8, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) drawGloss(ctx, -11, -8, 7.5, 5, -0.5, 0.48);
    drawFace(ctx, 4, 15, isSil, blink, 5.6, 15, 8.2, 18);
  },

  raspberry(ctx, isSil, { blink }) {
    const leafCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    // Solid berry backing ensures clean silhouette with zero holes
    ctx.fillStyle = isSil ? SIL_FILL : "#be123c";
    ctx.beginPath();
    ctx.moveTo(-64, -36);
    ctx.quadraticCurveTo(0, -60, 64, -36);
    ctx.bezierCurveTo(80, 46, 36, 116, 0, 120);
    ctx.bezierCurveTo(-36, 116, -80, 46, -64, -36);
    ctx.closePath();
    ctx.fill();

    const coords = [
      [-54, -34], [-18, -40], [18, -40], [54, -34],
      [-62, 6], [62, 6], [-22, 6], [22, 6],
      [-48, 48], [48, 48], [-16, 52], [16, 52],
      [-26, 86], [26, 86],
      [0, 108],
    ];
    drawDrupeCluster(ctx, coords, 26, "#fb7185", isSil, 0.4, "#be123c");

    // Soft center face drupelet cluster crest
    ctx.fillStyle = isSil ? SIL_FILL : "#f43f5e";
    ctx.strokeStyle = st;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 24, 34, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) drawGloss(ctx, -12, 8, 8, 5, -0.4, 0.42);

    // Flared berry calyx leaves + stem
    ctx.fillStyle = pickCol(isSil, "#15803d");
    ctx.beginPath();
    ctx.roundRect(-6, -122, 12, 36, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-68, -62);
    ctx.quadraticCurveTo(-36, -106, -10, -76);
    ctx.quadraticCurveTo(0, -104, 10, -76);
    ctx.quadraticCurveTo(36, -106, 68, -62);
    ctx.quadraticCurveTo(28, -44, 0, -56);
    ctx.quadraticCurveTo(-28, -44, -68, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 18, 17, isSil, blink, 5.8, 29, 8.8, 32);
  },

  blackberry(ctx, isSil, { blink }) {
    const leafCol = pickCol(isSil, "#15803d");
    const st = strokeCol(isSil);

    // Solid dark inner backing completely eliminates silhouette holes!
    ctx.fillStyle = isSil ? SIL_FILL : "#1e1b4b";
    ctx.beginPath();
    ctx.moveTo(-48, -46);
    ctx.quadraticCurveTo(0, -64, 48, -46);
    ctx.bezierCurveTo(68, 24, 42, 110, 0, 118);
    ctx.bezierCurveTo(-42, 110, -68, 24, -48, -46);
    ctx.closePath();
    ctx.fill();

    const coords = [
      [-42, -42], [0, -50], [42, -42],
      [-50, -2], [50, -2], [-18, -8], [18, -8],
      [-44, 38], [44, 38], [-16, 40], [16, 40],
      [-28, 78], [28, 78],
      [0, 110],
    ];
    drawDrupeCluster(ctx, coords, 25, "#4338ca", isSil, 0.45, "#1e1b4b");

    // Soft face berry center
    ctx.fillStyle = isSil ? SIL_FILL : "#3730a3";
    ctx.strokeStyle = st;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 28, 32, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) drawGloss(ctx, -11, 14, 7.5, 5, -0.4, 0.48);

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-64, -72);
    ctx.quadraticCurveTo(-36, -118, -8, -86);
    ctx.quadraticCurveTo(10, -126, 26, -86);
    ctx.quadraticCurveTo(48, -112, 64, -72);
    ctx.quadraticCurveTo(0, -54, -64, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 22, 16, isSil, blink, 5.6, 33, 8.5, 36);
  },

  blueberry(ctx, isSil, { t, blink }) {
    const cupCol = pickCol(isSil, "#1e3a8a");
    const st = strokeCol(isSil);

    drawVeinedLeaf(ctx, -28, -80, 68, 20, -2.55, isSil, "#22c55e", "#15803d", t, 1);

    const trace = () => {
      ctx.beginPath();
      ctx.arc(0, 16, 102, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, trace, isSil, "#2563eb", "#60a5fa", "#2563eb", "#1e3a8a", -40, -28, 138);
    if (!isSil) {
      drawGloss(ctx, -46, -34, 18, 12, -0.5, 0.48);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();

    // Signature flared 5-point blueberry crown cup
    ctx.fillStyle = cupCol;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(-34, -76);
    ctx.lineTo(-42, -112);
    ctx.lineTo(-16, -94);
    ctx.lineTo(0, -118);
    ctx.lineTo(16, -94);
    ctx.lineTo(42, -112);
    ctx.lineTo(34, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 14, 30, isSil, blink, 7.5, 28, 12, 32);
  },

  mulberry(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawVeinedLeaf(ctx, 26, -78, 72, 24, -0.32, isSil, "#22c55e", "#15803d", t, 1);

    ctx.save();
    ctx.rotate(0.16);
    ctx.strokeStyle = isSil ? SIL_FILL : "#78350f";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -124);
    ctx.lineTo(0, -74);
    ctx.stroke();

    // Solid white-cream cluster core so no gaps show
    ctx.fillStyle = isSil ? SIL_FILL : "#e2e8f0";
    ctx.beginPath();
    ctx.ellipse(0, 14, 34, 80, 0, 0, Math.PI * 2);
    ctx.fill();

    const coords = [
      [-20, -62], [20, -62], [0, -74],
      [-30, -26], [30, -26],
      [-32, 14], [32, 14],
      [-26, 54], [26, 54],
      [-14, 90], [14, 90], [0, 102],
    ];
    drawDrupeCluster(ctx, coords, 21, "#ffffff", isSil, 0.25, "#cbd5e1");

    ctx.fillStyle = isSil ? SIL_FILL : "#f8fafc";
    ctx.strokeStyle = st;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 16, 28, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 10, 15, isSil, blink, 5.4, 22, 8, 24);
    ctx.restore();
  },
};
