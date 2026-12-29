/**
 * 8 Tropical Fruit Painters (logical box [-160..160]).
 */
import {
  SIL_FILL,
  drawFace,
  drawGloss,
  drawStemAndLeaf,
  fillFruitGradient,
  pickCol,
  strokeCol,
} from "./shared.js";

export const TROPICAL_FRUITS = {
  banana(ctx, isSil, { blink }) {
    const tipCol = pickCol(isSil, "#78350f");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = "round";

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-98, -66);
      ctx.bezierCurveTo(-114, 50, -26, 124, 98, 92);
      ctx.bezierCurveTo(122, 86, 126, 56, 106, 42);
      ctx.bezierCurveTo(22, 46, -34, -4, -46, -84);
      ctx.quadraticCurveTo(-52, -122, -76, -122);
      ctx.quadraticCurveTo(-96, -122, -98, -66);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#facc15", "#fef08a", "#facc15", "#ca8a04", -48, -28, 165);
    if (!isSil) {
      // Curved peel ridge line for 3D banana volume
      ctx.strokeStyle = "#ca8a04";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-76, -64);
      ctx.bezierCurveTo(-84, 34, -12, 92, 96, 70);
      ctx.stroke();

      // Tiny dark brown blossom end cap
      ctx.fillStyle = tipCol;
      ctx.beginPath();
      ctx.ellipse(110, 62, 6, 11, 0.5, 0, Math.PI * 2);
      ctx.fill();
      drawGloss(ctx, -56, -24, 10, 30, -0.45, 0.45);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();

    ctx.fillStyle = tipCol;
    ctx.beginPath();
    ctx.roundRect(-84, -134, 24, 22, 6);
    ctx.fill();
    ctx.stroke();
    drawFace(ctx, 18, 22, isSil, blink, 6.8, 30, 10, 34);
  },

  pineapple(ctx, isSil, { blink }) {
    const leafCol = pickCol(isSil, "#16a34a");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    // Curving lush palm fronds
    const fronds = [
      [-34, -52, -92, -108, -14, -68, -68, -76],
      [34, -52, 92, -108, 14, -68, 68, -76],
      [-24, -58, -56, -134, -4, -72, -32, -96],
      [24, -58, 56, -134, 4, -72, 32, -96],
      [-16, -62, 0, -144, 16, -62, 0, -106],
    ];
    for (const [x1, y1, tx, ty, x2, y2, cxp, cyp] of fronds) {
      ctx.fillStyle = leafCol;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cxp, cyp, tx, ty);
      ctx.quadraticCurveTo((tx + x2) * 0.5, (ty + y2) * 0.5 - 8, x2, y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 32, 86, 98, 0, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, trace, isSil, "#eab308", "#fde047", "#eab308", "#b45309", -32, -12, 138);
    if (!isSil) {
      ctx.save();
      trace();
      ctx.clip();
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 3.6;
      for (let d = -120; d <= 120; d += 44) {
        ctx.beginPath();
        ctx.moveTo(d - 90, -70);
        ctx.lineTo(d + 90, 140);
        ctx.moveTo(d + 90, -70);
        ctx.lineTo(d - 90, 140);
        ctx.stroke();
      }
      ctx.restore();
      drawGloss(ctx, -40, -18, 14, 34, 0.25, 0.4);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 26, 28, isSil, blink, 7.5, 42, 12, 46);
  },

  mango(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemX: -2, stemY: -86, stemH: 40, leafX: 10, leafY: -106, leafRx: 36, leafRy: 14 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-6, -88);
      ctx.bezierCurveTo(88, -90, 114, 2, 74, 72);
      ctx.bezierCurveTo(38, 134, -44, 134, -46, 86);
      ctx.bezierCurveTo(-48, 54, -92, 24, -88, -26);
      ctx.bezierCurveTo(-84, -66, -48, -88, -6, -88);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#fb923c", "#f43f5e", "#fb923c", "#facc15", -38, -36, 160);
    if (!isSil) {
      drawGloss(ctx, -46, -24, 14, 34, 0.35, 0.42);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 8, 28, isSil, blink, 7.5, 24, 12, 28);
  },

  kiwi(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);

    // Back whole fuzzy kiwi
    const traceOuter = () => {
      ctx.beginPath();
      ctx.ellipse(-34, -18, 74, 88, -0.25, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, traceOuter, isSil, "#78350f", "#a16207", "#78350f", "#451a03", -56, -54, 118);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    traceOuter();
    ctx.stroke();
    if (!isSil) {
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      for (const [fx, fy] of [[-78, -58], [-86, -22], [-74, 24], [-58, -74]]) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx - 7, fy - 4);
        ctx.stroke();
      }
    }

    // Front sliced emerald kiwi oval showing sunburst core + black seeds
    const traceCut = () => {
      ctx.beginPath();
      ctx.ellipse(36, 22, 76, 90, 0.12, 0, Math.PI * 2);
    };
    ctx.fillStyle = isSil ? SIL_FILL : "#78350f";
    traceCut();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      const fleshGrad = ctx.createRadialGradient(36, 22, 16, 36, 22, 82);
      fleshGrad.addColorStop(0, "#bef264");
      fleshGrad.addColorStop(1, "#65a30d");
      ctx.fillStyle = fleshGrad;
      ctx.beginPath();
      ctx.ellipse(36, 22, 66, 80, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Sunburst cream rays around core
      ctx.strokeStyle = "rgba(254, 249, 195, 0.72)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.12;
        ctx.beginPath();
        ctx.moveTo(36, 22);
        ctx.lineTo(36 + Math.cos(a) * 44, 22 + Math.sin(a) * 54);
        ctx.stroke();
      }

      ctx.fillStyle = "#ecfccb";
      ctx.beginPath();
      ctx.ellipse(36, 22, 24, 32, 0.12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(36 + Math.cos(a) * 38, 22 + Math.sin(a) * 48, 3, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawFace(ctx, 18, 24, isSil, blink, 6.8, 32, 10, 36, 36);
  },

  avocado(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -124);
      ctx.bezierCurveTo(44, -124, 62, -52, 86, -6);
      ctx.bezierCurveTo(116, 48, 96, 126, 0, 128);
      ctx.bezierCurveTo(-96, 126, -116, 48, -86, -6);
      ctx.bezierCurveTo(-62, -52, -44, -124, 0, -124);
      ctx.closePath();
    };
    ctx.fillStyle = isSil ? SIL_FILL : "#14532d";
    ctx.strokeStyle = st;
    ctx.lineWidth = 6;
    trace();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      const avoGrad = ctx.createRadialGradient(0, -18, 10, 0, 22, 124);
      avoGrad.addColorStop(0, "#ecfccb");
      avoGrad.addColorStop(0.55, "#bef264");
      avoGrad.addColorStop(1, "#65a30d");
      ctx.fillStyle = avoGrad;
      ctx.beginPath();
      ctx.moveTo(0, -108);
      ctx.bezierCurveTo(36, -108, 52, -44, 72, -2);
      ctx.bezierCurveTo(98, 44, 82, 110, 0, 112);
      ctx.bezierCurveTo(-82, 110, -98, 44, -72, -2);
      ctx.bezierCurveTo(-52, -44, -36, -108, 0, -108);
      ctx.closePath();
      ctx.fill();

      const tracePit = () => {
        ctx.beginPath();
        ctx.arc(0, 42, 46, 0, Math.PI * 2);
      };
      fillFruitGradient(ctx, tracePit, false, "#78350f", "#b45309", "#78350f", "#451a03", -16, 22, 62);
      ctx.strokeStyle = st;
      ctx.lineWidth = 4.5;
      tracePit();
      ctx.stroke();
      drawGloss(ctx, -16, 24, 10, 14, -0.4, 0.44);
    }

    drawFace(ctx, -42, 22, isSil, blink, 6.8, -28, 9.5, -26);
  },

  coconut(ctx, isSil, { blink }) {
    const st = strokeCol(isSil);
    const trace = () => {
      ctx.beginPath();
      ctx.arc(0, 14, 108, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, trace, isSil, "#78350f", "#92400e", "#78350f", "#451a03", -42, -32, 142);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();

    // Jagged top coconut husk crown
    ctx.fillStyle = pickCol(isSil, "#92400e");
    ctx.beginPath();
    ctx.moveTo(-98, -32);
    ctx.lineTo(-76, -82);
    ctx.lineTo(-42, -62);
    ctx.lineTo(0, -112);
    ctx.lineTo(42, -62);
    ctx.lineTo(76, -82);
    ctx.lineTo(98, -32);
    ctx.quadraticCurveTo(0, -10, -98, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(0, 24, 86, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.ellipse(0, 26, 62, 52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFace(ctx, 20, 26, isSil, blink, 7.2, 34, 11, 38);
  },

  papaya(ctx, isSil, { t, blink }) {
    const st = strokeCol(isSil);
    drawStemAndLeaf(ctx, isSil, t, { stemX: 0, stemY: -102, stemH: 26, leafX: 10, leafY: -118, leafRx: 32, leafRy: 13 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -104);
      ctx.bezierCurveTo(64, -102, 102, -38, 94, 38);
      ctx.bezierCurveTo(86, 106, 48, 128, 0, 128);
      ctx.bezierCurveTo(-48, 128, -86, 106, -94, 38);
      ctx.bezierCurveTo(-102, -38, -64, -102, 0, -104);
      ctx.closePath();
    };
    fillFruitGradient(ctx, trace, isSil, "#65a30d", "#bef264", "#65a30d", "#3f6212", -36, -34, 150);
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();

    if (!isSil) {
      const fleshGrad = ctx.createRadialGradient(-12, 0, 12, 0, 20, 96);
      fleshGrad.addColorStop(0, "#fb923c");
      fleshGrad.addColorStop(1, "#ea580c");
      ctx.fillStyle = fleshGrad;
      ctx.beginPath();
      ctx.ellipse(0, 14, 76, 94, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(0, 56, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const [sx, sy] of [[-14, 38], [14, 38], [-18, 58], [0, 56], [18, 58], [-10, 76], [10, 76]]) {
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.beginPath();
        ctx.arc(sx - 1.5, sy - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawFace(ctx, -38, 26, isSil, blink, 7, -24, 10, -20);
  },

  dragon_fruit(ctx, isSil, { blink }) {
    const finCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    // Curving flame-like dragon fruit bracts
    const fins = [
      [-58, -56, -118, -90, -72, -14, -92, -52],
      [58, -56, 118, -90, 72, -14, 92, -52],
      [-74, 4, -132, -8, -78, 42, -106, 22],
      [74, 4, 132, -8, 78, 42, 106, 22],
      [-28, -84, -40, -140, 0, -96, -24, -116],
      [28, -84, 40, -140, 0, -96, 24, -116],
      [-60, 56, -110, 78, -54, 92, -84, 72],
      [60, 56, 110, 78, 54, 92, 84, 72],
    ];
    for (const [x1, y1, tx, ty, x2, y2, cxp, cyp] of fins) {
      ctx.fillStyle = finCol;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + tx) * 0.5, (y1 + ty) * 0.5 - 8, tx, ty);
      ctx.quadraticCurveTo(cxp, cyp, x2, y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 12, 82, 102, 0, 0, Math.PI * 2);
    };
    fillFruitGradient(ctx, trace, isSil, "#ec4899", "#f9a8d4", "#ec4899", "#be185d", -34, -26, 132);
    if (!isSil) {
      drawGloss(ctx, -38, -32, 14, 30, 0.3, 0.4);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 8, 28, isSil, blink, 7.5, 22, 12, 26);
  },
};
