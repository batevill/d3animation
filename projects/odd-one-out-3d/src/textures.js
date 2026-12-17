import * as THREE from "three";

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

/**
 * Generates procedural architectural travertine / limestone PBR maps
 * (albedo colorMap, roughnessMap, bumpMap) for realistic studio macro tabletops.
 */
export function createStoneTableTextures({
  size = 1024,
  seed = 101,
  baseHex = "#c7bca9",
  veinHex = "#a99a83",
} = {}) {
  const rng = mulberry32(seed);

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  // Warm base stone fill
  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "rgb(206, 206, 206)"; // ~0.81 roughness baseline
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "rgb(128, 128, 128)";
  bCtx.fillRect(0, 0, size, size);

  const baseCol = new THREE.Color(baseHex);
  const isDark = baseCol.r * 0.3 + baseCol.g * 0.59 + baseCol.b * 0.11 < 0.35;

  // Soft cloudy travertine/slate mineral bands
  for (let i = 0; i < 65; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = (0.14 + rng() * 0.35) * size;
    const ry = (0.04 + rng() * 0.14) * size;
    const alpha = (isDark ? 0.05 : 0.04) + rng() * 0.06;

    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate((rng() - 0.5) * 0.35);
    const grad = cCtx.createRadialGradient(0, 0, 0, 0, 0, rx);
    const c1 = isDark ? `rgba(18, 20, 26, ${alpha})` : `rgba(182, 168, 146, ${alpha})`;
    const c2 = isDark ? `rgba(98, 104, 118, ${alpha * 0.7})` : `rgba(246, 241, 232, ${alpha})`;
    grad.addColorStop(0, i % 2 === 0 ? c1 : c2);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    cCtx.fillStyle = grad;
    cCtx.scale(1, ry / rx);
    cCtx.beginPath();
    cCtx.arc(0, 0, rx, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    rCtx.save();
    rCtx.translate(x, y);
    rCtx.rotate((rng() - 0.5) * 0.35);
    rCtx.fillStyle = i % 2 === 0 ? "rgba(232, 232, 232, 0.09)" : "rgba(176, 176, 176, 0.09)";
    rCtx.scale(1, ry / rx);
    rCtx.beginPath();
    rCtx.arc(0, 0, rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();
  }

  // Subtle horizontal stone veins
  cCtx.strokeStyle = veinHex;
  for (let v = 0; v < 18; v++) {
    cCtx.beginPath();
    let y = rng() * size;
    cCtx.moveTo(0, y);
    for (let x = 32; x <= size; x += 32) {
      y += (rng() - 0.5) * 14;
      cCtx.lineTo(x, y);
    }
    cCtx.globalAlpha = 0.07 + rng() * 0.09;
    cCtx.lineWidth = 1.5 + rng() * 4.5;
    cCtx.stroke();
  }
  cCtx.globalAlpha = 1;

  // Fine mineral grain & micro travertine pores
  for (let p = 0; p < 5500; p++) {
    const px = rng() * size;
    const py = rng() * size;
    const pr = 0.6 + rng() * 1.9;
    const dark = rng() > 0.42;
    if (isDark) {
      cCtx.fillStyle = dark ? "rgba(10, 12, 16, 0.12)" : "rgba(195, 200, 215, 0.032)";
    } else {
      cCtx.fillStyle = dark ? "rgba(110, 96, 78, 0.08)" : "rgba(255, 252, 245, 0.09)";
    }
    cCtx.fillRect(px, py, pr, pr * (0.7 + rng() * 0.6));

    const bVal = dark ? 105 : 146;
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.22)`;
    bCtx.fillRect(px, py, pr, pr);

    const rVal = dark ? 225 : 185;
    rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.18)`;
    rCtx.fillRect(px, py, pr, pr);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = colorMap.wrapT = THREE.MirroredRepeatWrapping;
  colorMap.repeat.set(1, 1);
  colorMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.MirroredRepeatWrapping;
  roughnessMap.repeat.set(1, 1);
  roughnessMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.MirroredRepeatWrapping;
  bumpMap.repeat.set(1, 1);
  bumpMap.anisotropy = 4;

  return { colorMap, roughnessMap, bumpMap };
}

/**
 * Generates subtle micro-molded polymer/satin roughness map for realistic plastic/metal items.
 */
export function createMicroGrainRoughnessMap(size = 256, seed = 77) {
  const rng = mulberry32(seed);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");

  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 212 + Math.floor((rng() - 0.5) * 34);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Soft ambient-occlusion contact shadow blob under each resting 3D object.
 */
export function createContactShadowTexture(size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const r = size / 2;
  const grad = ctx.createRadialGradient(r, r, r * 0.18, r, r, r);
  grad.addColorStop(0.0, "rgba(28, 22, 16, 0.52)");
  grad.addColorStop(0.58, "rgba(28, 22, 16, 0.24)");
  grad.addColorStop(0.84, "rgba(28, 22, 16, 0.06)");
  grad.addColorStop(1.0, "rgba(28, 22, 16, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Warm golden reveal ring texture projected softly on the table under the odd item.
 */
export function createRevealRingTexture(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const c = size / 2;

  const glow = ctx.createRadialGradient(c, c, size * 0.22, c, c, size * 0.49);
  glow.addColorStop(0.0, "rgba(255, 224, 130, 0.0)");
  glow.addColorStop(0.55, "rgba(245, 180, 50, 0.18)");
  glow.addColorStop(0.72, "rgba(235, 162, 32, 0.92)");
  glow.addColorStop(0.78, "rgba(255, 232, 165, 0.85)");
  glow.addColorStop(0.84, "rgba(220, 145, 22, 0.25)");
  glow.addColorStop(1.0, "rgba(220, 145, 22, 0.0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
