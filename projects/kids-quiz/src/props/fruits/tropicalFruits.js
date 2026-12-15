/**
 * 8 Tropical Fruit Painters (logical box [-160..160]).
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

export const TROPICAL_FRUITS = {
  banana(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#facc15");
    const shadeCol = pickCol(isSil, "#eab308");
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
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, shadeCol, 0.36, 10, 86, 128, 44);
      drawGloss(ctx, -54, -22, 10, 32, -0.45, 0.44);
    }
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
    const bodyCol = pickCol(isSil, "#eab308");
    const shadeCol = pickCol(isSil, "#ca8a04");
    const leafCol = pickCol(isSil, "#16a34a");
    const st = strokeCol(isSil);

    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.fillStyle = leafCol;
    const fronds = [
      [-46, -54, -84, -118, -18, -68],
      [46, -54, 84, -118, 18, -68],
      [-28, -60, -48, -134, 0, -72],
      [28, -60, 48, -134, 0, -72],
      [-16, -64, 0, -140, 16, -64],
    ];
    for (const [x1, y1, tx, ty, x2, y2] of fronds) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(tx, ty);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 32, 86, 98, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      ctx.save();
      trace();
      ctx.clip();
      ctx.strokeStyle = shadeCol;
      ctx.lineWidth = 3.5;
      for (let d = -120; d <= 120; d += 44) {
        ctx.beginPath();
        ctx.moveTo(d - 90, -70);
        ctx.lineTo(d + 90, 140);
        ctx.moveTo(d + 90, -70);
        ctx.lineTo(d - 90, 140);
        ctx.stroke();
      }
      ctx.restore();
      drawGloss(ctx, -40, -18, 14, 34, 0.25, 0.36);
    }
    trace();
    ctx.lineWidth = 5.5;
    ctx.stroke();
    drawFace(ctx, 26, 28, isSil, blink, 7.5, 42, 12, 46);
  },

  mango(ctx, isSil, { t, blink }) {
    const bodyCol = pickCol(isSil, "#fb923c");
    const goldCol = pickCol(isSil, "#facc15");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemX: -2, stemY: -86, stemH: 40, leafX: 8, leafY: -108, leafRx: 38, leafRy: 14 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(-6, -88);
      ctx.bezierCurveTo(88, -90, 114, 2, 74, 72);
      ctx.bezierCurveTo(38, 134, -44, 134, -46, 86);
      ctx.bezierCurveTo(-48, 54, -92, 24, -88, -26);
      ctx.bezierCurveTo(-84, -66, -48, -88, -6, -88);
      ctx.closePath();
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawClippedShade(ctx, trace, goldCol, 0.55, -20, 74, 88, 62);
      drawGloss(ctx, -46, -24, 14, 34, 0.35, 0.42);
    }
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.stroke();
    drawFace(ctx, 8, 28, isSil, blink, 7.5, 24, 12, 28);
  },

  kiwi(ctx, isSil, { blink }) {
    const skinCol = pickCol(isSil, "#78350f");
    const fleshCol = pickCol(isSil, "#84cc16");
    const coreCol = pickCol(isSil, "#ecfccb");
    const st = strokeCol(isSil);

    // Back whole fuzzy kiwi
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(-34, -18, 74, 88, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front sliced emerald kiwi oval showing sunburst core + black seeds
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.ellipse(36, 22, 76, 90, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = fleshCol;
      ctx.beginPath();
      ctx.ellipse(36, 22, 66, 80, 0.12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.ellipse(36, 22, 26, 34, 0.12, 0, Math.PI * 2);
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
    const skinCol = pickCol(isSil, "#14532d");
    const fleshCol = pickCol(isSil, "#bef264");
    const pitCol = pickCol(isSil, "#78350f");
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
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 6;
    trace();
    ctx.fill();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = fleshCol;
      ctx.beginPath();
      ctx.moveTo(0, -108);
      ctx.bezierCurveTo(36, -108, 52, -44, 72, -2);
      ctx.bezierCurveTo(98, 44, 82, 110, 0, 112);
      ctx.bezierCurveTo(-82, 110, -98, 44, -72, -2);
      ctx.bezierCurveTo(-52, -44, -36, -108, 0, -108);
      ctx.closePath();
      ctx.fill();

      // Big signature brown seed pit
      ctx.fillStyle = pitCol;
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 42, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGloss(ctx, -16, 24, 10, 14, -0.4, 0.42);
    }

    drawFace(ctx, -42, 22, isSil, blink, 6.8, -28, 9.5, -26);
  },

  coconut(ctx, isSil, { blink }) {
    const shellCol = pickCol(isSil, "#78350f");
    const meatCol = pickCol(isSil, "#ffffff");
    const waterCol = pickCol(isSil, "#e0f2fe");
    const st = strokeCol(isSil);

    // Jagged cracked shell crown top + brown coconut half
    const trace = () => {
      ctx.beginPath();
      ctx.arc(0, 14, 108, 0, Math.PI * 2);
    };
    ctx.fillStyle = shellCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.fill();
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
      // Snowy white meat inner ring
      ctx.fillStyle = meatCol;
      ctx.beginPath();
      ctx.ellipse(0, 24, 86, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = waterCol;
      ctx.beginPath();
      ctx.ellipse(0, 26, 62, 52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFace(ctx, 20, 26, isSil, blink, 7.2, 34, 11, 38);
  },

  papaya(ctx, isSil, { t, blink }) {
    const skinCol = pickCol(isSil, "#65a30d");
    const fleshCol = pickCol(isSil, "#f97316");
    const st = strokeCol(isSil);

    drawStemAndLeaf(ctx, isSil, t, { stemX: 0, stemY: -102, stemH: 26, leafX: 8, leafY: -120, leafRx: 32, leafRy: 13 });

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, -104);
      ctx.bezierCurveTo(64, -102, 102, -38, 94, 38);
      ctx.bezierCurveTo(86, 106, 48, 128, 0, 128);
      ctx.bezierCurveTo(-48, 128, -86, 106, -94, 38);
      ctx.bezierCurveTo(-102, -38, -64, -102, 0, -104);
      ctx.closePath();
    };
    ctx.fillStyle = skinCol;
    ctx.strokeStyle = st;
    ctx.lineWidth = 5.5;
    trace();
    ctx.fill();
    trace();
    ctx.stroke();

    if (!isSil) {
      ctx.fillStyle = fleshCol;
      ctx.beginPath();
      ctx.ellipse(0, 14, 76, 94, 0, 0, Math.PI * 2);
      ctx.fill();

      // Teardrop black seed cavity at lower center
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.ellipse(0, 56, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1e293b";
      for (const [sx, sy] of [[-14, 38], [14, 38], [-18, 58], [0, 56], [18, 58], [-10, 76], [10, 76]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawFace(ctx, -38, 26, isSil, blink, 7, -24, 10, -20);
  },

  dragon_fruit(ctx, isSil, { blink }) {
    const bodyCol = pickCol(isSil, "#ec4899");
    const finCol = pickCol(isSil, "#22c55e");
    const st = strokeCol(isSil);

    // Flaming dragon scales jutting outward around pink oval (distinct silhouette!)
    ctx.strokeStyle = st;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.fillStyle = finCol;
    const fins = [
      [-58, -56, -118, -88, -72, -16],
      [58, -56, 118, -88, 72, -16],
      [-74, 4, -130, -8, -78, 42],
      [74, 4, 130, -8, 78, 42],
      [-28, -84, -38, -138, 0, -96],
      [28, -84, 38, -138, 0, -96],
      [-60, 56, -108, 76, -54, 92],
      [60, 56, 108, 76, 54, 92],
    ];
    for (const [x1, y1, tx, ty, x2, y2] of fins) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(tx, ty);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const trace = () => {
      ctx.beginPath();
      ctx.ellipse(0, 12, 82, 102, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = bodyCol;
    trace();
    ctx.fill();
    if (!isSil) {
      drawGloss(ctx, -38, -32, 14, 30, 0.3, 0.36);
    }
    trace();
    ctx.lineWidth = 5.5;
    ctx.stroke();
    drawFace(ctx, 8, 28, isSil, blink, 7.5, 22, 12, 26);
  },
};
