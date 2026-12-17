import * as THREE from "three";
import { createCanvasTexture, createFlatExtrudeGeometry, createRoundedRectShape, enableShadows, makeResourceBundle } from "./itemUtils.js";

function createRulerTexture(withMarks = true) {
  return createCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = "#dfb87e";
    ctx.fillRect(0, 0, w, h);

    // Subtle wood grain streaks
    ctx.strokeStyle = "rgba(155, 108, 56, 0.16)";
    ctx.lineWidth = 2;
    for (let y = 10; y < h; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.35, y + 4, w * 0.65, y - 4, w, y + 2);
      ctx.stroke();
    }

    if (!withMarks) return;

    ctx.strokeStyle = "#261d14";
    ctx.fillStyle = "#261d14";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";

    const margin = 24;
    const usable = w - margin * 2;
    const totalTicks = 50;
    for (let i = 0; i <= totalTicks; i++) {
      const x = margin + (i / totalTicks) * usable;
      const isCm = i % 5 === 0;
      const isHalf = i % 5 === 0 && i % 10 !== 0;
      const tickLen = isCm ? (isHalf ? 30 : 38) : 18;
      ctx.lineWidth = isCm ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tickLen);
      ctx.stroke();

      if (i % 10 === 0) {
        ctx.fillText(String(i / 5), x, 66);
      }
    }
  });
}

function buildBrokenRulerGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.38, -0.15);
  s.lineTo(0.28, -0.15);
  s.lineTo(0.18, -0.05);
  s.lineTo(0.26, 0.03);
  s.lineTo(0.16, 0.15);
  s.lineTo(-0.38, 0.15);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
}

export const RULERS_ITEM = {
  id: "rulers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["broken_end", "no_markings"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.56, 1.56],
  contactShadowRotationY: 0.56,
  contactShadowOpacity: 0.54,
  revealLift: 0.96,
  revealTiltX: 0.22,
  revealSpin: 0.26,

  createSharedResources(textures) {
    const markedTex = createRulerTexture(true);
    const plainTex = createRulerTexture(false);

    const markedMat = new THREE.MeshStandardMaterial({
      map: markedTex,
      roughness: 0.55,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const plainMat = new THREE.MeshStandardMaterial({
      map: plainTex,
      roughness: 0.55,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const woodSideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfb87e"),
      roughness: 0.55,
      metalness: 0.02,
    });
    const markPlateGeo = new THREE.PlaneGeometry(1.1, 0.28);
    markPlateGeo.rotateX(-Math.PI / 2);

    const geometries = {
      fullBody: createFlatExtrudeGeometry(createRoundedRectShape(1.14, 0.3, 0.025), {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
      }),
      brokenBody: buildBrokenRulerGeo(),
      markPlate: markPlateGeo,
      brokenPlate: (() => {
        const g = new THREE.PlaneGeometry(0.56, 0.27);
        g.rotateX(-Math.PI / 2);
        return g;
      })(),
    };

    return makeResourceBundle({
      materials: [markedMat, plainMat, woodSideMat],
      geometries,
      textures: [markedTex, plainTex],
      extra: { markedMat, plainMat, woodSideMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, markedMat, plainMat, woodSideMat } = resources;
    const group = new THREE.Group();

    const broken = isOdd && diffType === "broken_end";
    const noMarkings = isOdd && diffType === "no_markings";

    const body = new THREE.Mesh(broken ? geometries.brokenBody : geometries.fullBody, woodSideMat);
    group.add(body);

    const plate = new THREE.Mesh(
      broken ? geometries.brokenPlate : geometries.markPlate,
      noMarkings ? plainMat : markedMat
    );
    plate.position.set(broken ? -0.1 : 0, 0.062, 0);
    group.add(plate);

    group.rotation.y = 0.98;
    return enableShadows(group);
  },
};
