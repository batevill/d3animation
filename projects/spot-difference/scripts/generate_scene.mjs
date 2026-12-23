import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const assetsDir = path.join(projectDir, "assets");
const catalogPath = path.join(projectDir, "data", "catalog.json");

const W = 990;
const H = 636;

export function loadCatalog() {
  return JSON.parse(fs.readFileSync(catalogPath, "utf8"));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function hueShiftImage(img, hueDeltaDeg, satScale = 1.0) {
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, c.width, c.height);
  const d = imgData.data;
  const shift = (((hueDeltaDeg % 360) + 360) % 360) / 360;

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

    if (s < 0.08) continue;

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

function drawGroundedProp(ctx, img, { x, bottomY, height, maxWidth = 0, flipX = false, rotDeg = 0, scale = 1, shadow = 0.34 }) {
  let dh = height * scale;
  let dw = img.width * (dh / img.height);
  if (maxWidth > 0 && dw > maxWidth * scale) {
    const f = (maxWidth * scale) / dw;
    dw *= f;
    dh *= f;
  }

  // Grounded contact shadow
  ctx.save();
  ctx.fillStyle = `rgba(15, 23, 42, ${shadow})`;
  ctx.beginPath();
  ctx.ellipse(x, bottomY - 3, dw * 0.43, Math.max(7, dh * 0.085), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, bottomY - dh / 2);
  if (rotDeg) ctx.rotate((rotDeg * Math.PI) / 180);
  if (flipX) ctx.scale(-1, 1);
  ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
  ctx.shadowBlur = 13;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

export async function generateSpotFrames({ sceneId = "kitchen", seed = 101, outDir }) {
  const catalog = loadCatalog();
  const sceneSpec = catalog.scenes.find((s) => s.id === sceneId) || catalog.scenes[0];
  const rng = mulberry32(seed);

  const slots = shuffle(sceneSpec.slots, rng);
  const propsPool = shuffle(sceneSpec.pool, rng);

  // Assign compatible props to slots respecting slot.allow restrictions
  const remainingProps = new Set(propsPool);
  const pickPropForSlot = (slot) => {
    const allowed = Array.isArray(slot.allow)
      ? [...remainingProps].filter((pid) => slot.allow.includes(pid))
      : [...remainingProps];
    const chosen = allowed[0] || [...remainingProps][0];
    remainingProps.delete(chosen);
    return chosen;
  };

  // Reserve 1 slot for 'add' difference, and fill 7-8 slots in Frame A
  const addSlot = slots[0];
  const occupiedCount = Math.min(slots.length - 1, 7 + Math.floor(rng() * 2));
  const occupiedSlots = slots.slice(1, 1 + occupiedCount);

  const placements = occupiedSlots
    .map((slot) => {
      const propId = pickPropForSlot(slot);
      return {
        slot,
        propId,
        propMeta: catalog.props[propId],
      };
    })
    .sort((a, b) => a.slot.bottomY - b.slot.bottomY);

  const spareProps = [...remainingProps];

  // Assign 5 distinct differences spread across placements & spatial zones
  const chosenSlotIds = new Set();
  const chosenZones = new Set([addSlot.zone]);
  const pickPlacement = (pred) => {
    const candidates = placements.filter((p) => !chosenSlotIds.has(p.slot.id) && pred(p));
    if (!candidates.length) return null;
    const spread = candidates.find((p) => !chosenZones.has(p.slot.zone)) || candidates[0];
    chosenSlotIds.add(spread.slot.id);
    chosenZones.add(spread.slot.zone);
    return spread;
  };

  const diffPlans = [];

  // 1) Easy/Medium: Color change (hue shift)
  const hueTarget = pickPlacement((p) => Array.isArray(p.propMeta?.hue));
  if (hueTarget) {
    diffPlans.push({ type: "hue", placement: hueTarget });
  }

  // 2) Medium: Horizontal flip on asymmetric prop
  const flipTarget = pickPlacement((p) => p.propMeta?.asym === true);
  if (flipTarget) {
    diffPlans.push({ type: "flip", placement: flipTarget });
  }

  // 3) Easy: Remove one prop in Frame B
  const removeTarget = pickPlacement(() => true);
  if (removeTarget) {
    diffPlans.push({ type: "remove", placement: removeTarget });
  }

  // 4) Medium: Add a brand new prop in addSlot in Frame B
  const addAllowed = Array.isArray(addSlot.allow)
    ? spareProps.filter((pid) => addSlot.allow.includes(pid))
    : spareProps;
  const addPropId = addAllowed[0] || spareProps[0] || propsPool[propsPool.length - 1];
  const addUsedIdx = spareProps.indexOf(addPropId);
  if (addUsedIdx >= 0) spareProps.splice(addUsedIdx, 1);
  diffPlans.push({
    type: "add",
    slot: addSlot,
    propId: addPropId,
    propMeta: catalog.props[addPropId],
  });

  // 5) Harder/Clever: Tilt (if slot allows), Swap, Scale, or 2nd Hue
  const cleverTarget =
    pickPlacement((p) => !p.slot.noTilt && p.propMeta?.tilt === true) ||
    pickPlacement((p) => Array.isArray(p.propMeta?.hue)) ||
    pickPlacement(() => true);
  if (cleverTarget) {
    if (!cleverTarget.slot.noTilt && cleverTarget.propMeta?.tilt) {
      diffPlans.push({ type: "tilt", placement: cleverTarget, rotDeg: rng() > 0.5 ? -20 : 20 });
    } else {
      const swapAllowed = Array.isArray(cleverTarget.slot.allow)
        ? spareProps.filter((pid) => cleverTarget.slot.allow.includes(pid))
        : spareProps;
      if (swapAllowed[0]) {
        diffPlans.push({
          type: "swap",
          placement: cleverTarget,
          newPropId: swapAllowed[0],
          newPropMeta: catalog.props[swapAllowed[0]],
        });
      } else {
        diffPlans.push({ type: "scale", placement: cleverTarget, scale: 0.72 });
      }
    }
  }

  // Load images needed
  const bgImg = await loadImage(path.join(assetsDir, "scenes", sceneSpec.bg));
  const neededPropIds = new Set(placements.map((p) => p.propId));
  for (const d of diffPlans) {
    if (d.propId) neededPropIds.add(d.propId);
    if (d.newPropId) neededPropIds.add(d.newPropId);
  }

  const propImgs = new Map();
  await Promise.all(
    [...neededPropIds].map(async (pid) => {
      const img = await loadImage(path.join(assetsDir, "props", `${pid}.png`));
      propImgs.set(pid, img);
    })
  );

  // Build Frame A and Frame B
  fs.mkdirSync(outDir, { recursive: true });
  const frameAPath = path.join(outDir, "frame_a.png");
  const frameBPath = path.join(outDir, "frame_b.png");

  // Frame A
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.drawImage(bgImg, 0, 0, W, H);
    for (const p of placements) {
      drawGroundedProp(ctx, propImgs.get(p.propId), {
        x: p.slot.x,
        bottomY: p.slot.bottomY,
        height: p.slot.height,
        maxWidth: p.slot.maxWidth || 0,
        shadow: p.slot.shadow,
      });
    }
    fs.writeFileSync(frameAPath, c.toBuffer("image/png"));
  }

  // Frame B
  {
    const c = createCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.drawImage(bgImg, 0, 0, W, H);

    const bItems = placements.map((p) => ({
      slot: p.slot,
      propId: p.propId,
      img: propImgs.get(p.propId),
      flipX: false,
      rotDeg: 0,
      scale: 1,
      hidden: false,
    }));

    for (const d of diffPlans) {
      if (d.type === "add") {
        bItems.push({
          slot: d.slot,
          propId: d.propId,
          img: propImgs.get(d.propId),
          flipX: false,
          rotDeg: 0,
          scale: 1,
          hidden: false,
        });
        continue;
      }
      const target = bItems.find((item) => item.slot.id === d.placement.slot.id);
      if (!target) continue;
      if (d.type === "remove") target.hidden = true;
      else if (d.type === "flip") target.flipX = true;
      else if (d.type === "tilt") target.rotDeg = d.rotDeg;
      else if (d.type === "scale") target.scale = d.scale;
      else if (d.type === "hue") {
        const [deg, sat] = d.placement.propMeta.hue;
        target.img = hueShiftImage(target.img, deg, sat);
      } else if (d.type === "swap") {
        target.propId = d.newPropId;
        target.img = propImgs.get(d.newPropId);
      }
    }

    bItems.sort((a, b) => a.slot.bottomY - b.slot.bottomY);
    for (const item of bItems) {
      if (item.hidden) continue;
      drawGroundedProp(ctx, item.img, {
        x: item.slot.x,
        bottomY: item.slot.bottomY,
        height: item.slot.height,
        maxWidth: item.slot.maxWidth || 0,
        flipX: item.flipX,
        rotDeg: item.rotDeg,
        scale: item.scale,
        shadow: item.slot.shadow,
      });
    }
    fs.writeFileSync(frameBPath, c.toBuffer("image/png"));
  }

  // Human-readable diff descriptions (stored ONLY in .txt, never in video)
  const diffsUz = [];
  const diffsEn = [];
  for (const d of diffPlans) {
    if (d.type === "hue") {
      const m = d.placement.propMeta;
      diffsUz.push(`${m.uz} rangi o'zgargan`);
      diffsEn.push(`${m.en} changed color`);
    } else if (d.type === "flip") {
      const m = d.placement.propMeta;
      diffsUz.push(`${m.uz} teskari tomonga burilgan`);
      diffsEn.push(`${m.en} flipped horizontally`);
    } else if (d.type === "remove") {
      const m = d.placement.propMeta;
      diffsUz.push(`${m.uz} yo'qolgan`);
      diffsEn.push(`${m.en} removed`);
    } else if (d.type === "add") {
      const m = d.propMeta;
      diffsUz.push(`${m.uz} qo'shilgan`);
      diffsEn.push(`${m.en} added`);
    } else if (d.type === "tilt") {
      const m = d.placement.propMeta;
      diffsUz.push(`${m.uz} qiyshayib qolgan`);
      diffsEn.push(`${m.en} tilted`);
    } else if (d.type === "scale") {
      const m = d.placement.propMeta;
      diffsUz.push(`${m.uz} kichraygan`);
      diffsEn.push(`${m.en} shrunk`);
    } else if (d.type === "swap") {
      const m1 = d.placement.propMeta;
      const m2 = d.newPropMeta;
      diffsUz.push(`${m1.uz} o'rniga ${m2.uz} qo'yilgan`);
      diffsEn.push(`${m1.en} replaced by ${m2.en}`);
    }
  }

  return {
    sceneId: sceneSpec.id,
    sceneTitle: sceneSpec.title,
    seed,
    frameA: frameAPath,
    frameB: frameBPath,
    diffsUz,
    diffsEn,
  };
}
