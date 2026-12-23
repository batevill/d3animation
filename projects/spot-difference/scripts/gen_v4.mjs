import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const v4Dir = path.join(projectDir, "assets", "v4");

const W = 990;
const H = 636;

// Exact RGB->HSL->RGB hue shift preserving shading, specular highlights and alpha
function hueShiftImage(img, hueDeltaDeg, satScale = 1.0) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  const shift = ((hueDeltaDeg % 360) + 360) % 360 / 360;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const diff = max - min;
      s = l > 0.5 ? diff / (2 - max - min) : diff / (max + min);
      if (max === r) h = (g - b) / diff + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / diff + 2;
      else h = (r - g) / diff + 4;
      h /= 6;
    }

    if (s < 0.08) continue; // keep neutral whites/grays/blacks intact

    h = (h + shift) % 1;
    s = Math.min(1, s * satScale);

    const hue2rgb = (p, q, t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    d[i] = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
    d[i + 1] = Math.round(hue2rgb(p, q, h) * 255);
    d[i + 2] = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);
  }

  ctx.putImageData(imgData, 0, 0);
  return c;
}

function drawGroundedProp(ctx, img, { cx, bottomY, height, flipX = false, rotDeg = 0, shadowAlpha = 0.34 }) {
  const scale = height / img.height;
  const dw = img.width * scale;
  const dh = height;

  // Ground contact shadow
  ctx.save();
  ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 4, dw * 0.44, Math.max(8, dh * 0.09), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Prop with subtle directional drop shadow
  ctx.save();
  ctx.translate(cx, bottomY - dh / 2);
  if (rotDeg) ctx.rotate((rotDeg * Math.PI) / 180);
  if (flipX) ctx.scale(-1, 1);
  ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

async function buildKitchenFrames(outDir) {
  const bg = await loadImage(path.join(v4Dir, "scenes", "kitchen_bg.png"));
  const pDir = path.join(v4Dir, "props", "kitchen");
  const [teapot, honey, croissants, basil, mug, lemon, bread, timer] = await Promise.all([
    loadImage(path.join(pDir, "teapot.png")),
    loadImage(path.join(pDir, "honey.png")),
    loadImage(path.join(pDir, "croissants.png")),
    loadImage(path.join(pDir, "basil.png")),
    loadImage(path.join(pDir, "mug.png")),
    loadImage(path.join(pDir, "lemon.png")),
    loadImage(path.join(pDir, "bread.png")),
    loadImage(path.join(pDir, "timer.png")),
  ]);
  const teapotBlue = hueShiftImage(teapot, 215, 1.05);

  for (const [tag, isB] of [["frame_a.png", false], ["frame_b.png", true]]) {
    const c = createCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.drawImage(bg, 0, 0, W, H);

    // Wall shelf props
    drawGroundedProp(ctx, basil, { cx: 830, bottomY: 136, height: 128, shadowAlpha: 0.25 });
    // DIFF 3: Blue mug added on wall shelf in B
    if (isB) {
      drawGroundedProp(ctx, mug, { cx: 695, bottomY: 132, height: 92, shadowAlpha: 0.25 });
    }

    // Back row on wooden countertop
    // DIFF 1: Teapot hue shifted Red -> Cobalt Blue
    drawGroundedProp(ctx, isB ? teapotBlue : teapot, { cx: 165, bottomY: 500, height: 175 });
    drawGroundedProp(ctx, honey, { cx: 340, bottomY: 472, height: 176 });
    drawGroundedProp(ctx, croissants, { cx: 525, bottomY: 486, height: 138 });

    // DIFF 5: Timer tilted + glowing red alert arcs in B
    drawGroundedProp(ctx, timer, {
      cx: 855,
      bottomY: 492,
      height: 165,
      rotDeg: isB ? -18 : 0,
    });
    if (isB) {
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      for (const r of [14, 24]) {
        ctx.beginPath();
        ctx.arc(786, 354, r, Math.PI * 0.9, Math.PI * 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(902, 336, r, -Math.PI * 0.4, Math.PI * 0.15);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Front row on wooden countertop
    // DIFF 2: Lemon removed in B
    if (!isB) {
      drawGroundedProp(ctx, lemon, { cx: 355, bottomY: 586, height: 108 });
    }
    // DIFF 4: Bread cutting board flipped horizontally in B
    drawGroundedProp(ctx, bread, { cx: 675, bottomY: 586, height: 145, flipX: isB });

    fs.writeFileSync(path.join(outDir, tag), c.toBuffer("image/png"));
  }

  return {
    sceneTitle: { uz: "Quyoshli oshxona", en: "Sunny Kitchen" },
    frameA: path.join(outDir, "frame_a.png"),
    frameB: path.join(outDir, "frame_b.png"),
    diffs: [
      "Choynak rangi o'zgargan (qizil -> ko'k)",
      "Sariq limon yo'qolgan",
      "Yuqori tokchaga ko'k krujka qo'shilgan",
      "Non taxtakachi teskari tomonga burilgan",
      "Oshxona taymeri qiyshayib jiringlayapti",
    ],
  };
}

async function buildParkFrames(outDir) {
  const bg = await loadImage(path.join(v4Dir, "scenes", "park_bg.png"));
  const pDir = path.join(v4Dir, "props", "park");
  const [basket, ball, sailboat, cat, donut, ladybug, thermos, grapes] = await Promise.all([
    loadImage(path.join(pDir, "basket.png")),
    loadImage(path.join(pDir, "ball.png")),
    loadImage(path.join(pDir, "sailboat.png")),
    loadImage(path.join(pDir, "cat.png")),
    loadImage(path.join(pDir, "donut.png")),
    loadImage(path.join(pDir, "ladybug.png")),
    loadImage(path.join(pDir, "thermos.png")),
    loadImage(path.join(pDir, "grapes.png")),
  ]);
  const ballBlue = hueShiftImage(ball, 215, 1.05);
  const grapesGreen = hueShiftImage(grapes, 150, 1.15);

  for (const [tag, isB] of [["frame_a.png", false], ["frame_b.png", true]]) {
    const c = createCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.drawImage(bg, 0, 0, W, H);

    // Left grass & edge
    drawGroundedProp(ctx, sailboat, { cx: 215, bottomY: 432, height: 145 });
    // DIFF 1: Beach ball hue shifted Red -> Blue
    drawGroundedProp(ctx, isB ? ballBlue : ball, { cx: 165, bottomY: 545, height: 136 });

    // Picnic blanket center
    drawGroundedProp(ctx, basket, { cx: 485, bottomY: 485, height: 162 });
    drawGroundedProp(ctx, thermos, { cx: 615, bottomY: 485, height: 158 });

    // DIFF 4: Cat flipped horizontally in B
    drawGroundedProp(ctx, cat, { cx: 745, bottomY: 492, height: 175, flipX: isB });

    // Front blanket
    // DIFF 2: Pink donut removed in B
    if (!isB) {
      drawGroundedProp(ctx, donut, { cx: 345, bottomY: 572, height: 108 });
    }
    // DIFF 5: Grapes purple -> bright green
    drawGroundedProp(ctx, isB ? grapesGreen : grapes, { cx: 510, bottomY: 582, height: 132 });

    // DIFF 3: Ladybug added on grass right in B
    if (isB) {
      drawGroundedProp(ctx, ladybug, { cx: 810, bottomY: 578, height: 102 });
    }

    fs.writeFileSync(path.join(outDir, tag), c.toBuffer("image/png"));
  }

  return {
    sceneTitle: { uz: "Bog'dagi piknik", en: "Park Picnic" },
    frameA: path.join(outDir, "frame_a.png"),
    frameB: path.join(outDir, "frame_b.png"),
    diffs: [
      "Plyaj koptogi rangi o'zgargan (qizil -> ko'k)",
      "Pushti ponchik (donut) yo'qolgan",
      "O'ng tomondagi o't ustiga xonqizi qo'shilgan",
      "Malla mushukcha teskari tomonga qarab o'tiribdi",
      "Uzum rangi o'zgargan (binafsha -> yashil)",
    ],
  };
}

export async function generateV4Frames(sceneId, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  if (sceneId === "park") return buildParkFrames(outDir);
  return buildKitchenFrames(outDir);
}
