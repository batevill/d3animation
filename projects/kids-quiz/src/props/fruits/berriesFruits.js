/**
 * 6 Berries & Vine Fruit Painters (logical box [-160..160]).
 */
import {
  SIL_FILL,
  drawClippedShade,
  drawDrupeCluster,
  drawFace,
  drawGloss,
  drawTeardropSeeds,
  pickCol,
  strokeCol,
} from "./shared.js";

export const BERRIES_FRUITS = {
  strawberry(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#f43f5e");
    const shadeCol = pickCol(isSil, "#e11d48");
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
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.fill();

    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.35, 38, 76, 86, 68);
      drawTeardropSeeds(
        ctx,
        [[-54, -22], [54, -22], [-64, 26], [64, 26], [-36, 72], [36, 72], [0, 96]],
        seedCol,
        5,
        8
      );
      drawGloss(ctx, -56, -34, 12, 26, 0.32, 0.36);
    }

    trace();
    ctx.stroke();

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-72, -78);
    ctx.quadraticCurveTo(-46, -128, -16, -88);
    ctx.quadraticCurveTo(0, -140, 16, -88);
    ctx.quadraticCurveTo(46, -128, 72, -78);
    ctx.quadraticCurveTo(34, -52, 0, -64);
    ctx.quadraticCurveTo(-34, -52, -72, -78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 10, 28, isSil, blink, 7.5, 24, 11, 28);
  },

  grapes(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#a855f7");
    const leafCol = pickCol(isSil, "#22c55e");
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

    ctx.beginPath();
    ctx.moveTo(-8, -112);
    ctx.bezierCurveTo(-42, -132, -54, -92, -32, -88);
    ctx.stroke();

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.ellipse(34, -106, 36, 17, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const coords = [
      [-46, -54], [0, -54], [46, -54],
      [-58, -10], [58, -10], [-28, -12], [28, -12],
      [-38, 36], [38, 36],
      [-20, 80], [20, 80],
      [0, 114],
    ];
    drawDrupeCluster(ctx, coords, 29, bodyCol, isSil, 0.4);

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 6, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) drawGloss(ctx, -12, -10, 8, 5.5, -0.5, 0.42);
    drawFace(ctx, 2, 16, isSil, blink, 5.8, 13, 8.5, 16);
  },

  raspberry(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#e11d48");
    const leafCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    const coords = [
      [-58, -34], [-18, -38], [18, -38], [58, -34],
      [-64, 6], [64, 6],
      [-50, 48], [50, 48],
      [-26, 86], [26, 86],
      [0, 108],
    ];
    drawDrupeCluster(ctx, coords, 28, bodyCol, isSil, 0.35);

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 26, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) drawGloss(ctx, -16, 4, 9, 6, -0.5, 0.36);

    // Flared berry calyx leaves
    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-66, -64);
    ctx.quadraticCurveTo(-24, -108, 0, -76);
    ctx.quadraticCurveTo(0, -130, 0, -130);
    ctx.quadraticCurveTo(18, -100, 66, -64);
    ctx.quadraticCurveTo(22, -46, 0, -56);
    ctx.quadraticCurveTo(-22, -46, -66, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 20, 20, isSil, blink, 6.2, 32, 9.5, 34);
  },

  blackberry(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#312e81");
    const leafCol = pickCol(isSil, "#15803d");
    const st = strokeCol(isSil);

    const coords = [
      [-44, -44], [0, -52], [44, -44],
      [-52, -4], [52, -4],
      [-46, 38], [46, 38],
      [-30, 78], [30, 78],
      [0, 112],
    ];
    drawDrupeCluster(ctx, coords, 26, bodyCol, isSil, 0.42);

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 32, 42, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isSil) drawGloss(ctx, -14, 12, 8, 6, -0.4, 0.45);

    ctx.fillStyle = leafCol;
    ctx.beginPath();
    ctx.moveTo(-64, -74);
    ctx.lineTo(-26, -124);
    ctx.lineTo(-4, -90);
    ctx.lineTo(14, -130);
    ctx.lineTo(30, -90);
    ctx.lineTo(66, -74);
    ctx.quadraticCurveTo(0, -56, -64, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 26, 18, isSil, blink, 6, 38, 9, 42);
  },

  blueberry(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#2563eb");
    const shadeCol = pickCol(isSil, "#1d4ed8");
    const cupCol = pickCol(isSil, "#1e3a8a");
    const leafCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    // Leaf peeking left of blueberry crown
    ctx.save();
    ctx.translate(-34, -84);
    ctx.rotate(-0.4 + Math.sin(t * 3) * 0.05);
    ctx.fillStyle = leafCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(-28, -4, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const trace = () => {
      ctx.beginPath();
      ctx.arc(0, 16, 102, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.36, 36, 74, 92, 62);
      drawGloss(ctx, -46, -34, 18, 12, -0.5, 0.45);
    }
    trace();
    ctx.stroke();

    // Signature flared 5-point zigzag blueberry crown cup on top
    ctx.fillStyle = cupCol;
    ctx.beginPath();
    ctx.moveTo(-34, -76);
    ctx.lineTo(-44, -112);
    ctx.lineTo(-16, -94);
    ctx.lineTo(0, -118);
    ctx.lineTo(16, -94);
    ctx.lineTo(44, -112);
    ctx.lineTo(34, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 14, 30, isSil, blink, 7.5, 28, 12, 32);
  },

  mulberry(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#f1f5f9");
    const leafCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    // Heart-shaped mulberry leaf behind top
    ctx.save();
    ctx.translate(42, -74);
    ctx.rotate(-0.3 + Math.sin(t * 2.5) * 0.04);
    ctx.fillStyle = leafCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(0.18);
    ctx.strokeStyle = isSil ? SIL_FILL : "#78350f";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -124);
    ctx.lineTo(0, -74);
    ctx.stroke();

    const coords = [
      [-22, -62], [22, -62],
      [-32, -26], [32, -26],
      [-34, 14], [34, 14],
      [-28, 54], [28, 54],
      [-14, 92], [14, 92],
    ];
    drawDrupeCluster(ctx, coords, 24, bodyCol, isSil, 0);

    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 16, 36, 76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawFace(ctx, 14, 17, isSil, blink, 5.5, 26, 8.5, 28);
    ctx.restore();
  },
};
