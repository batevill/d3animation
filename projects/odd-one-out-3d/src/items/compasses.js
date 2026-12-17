import * as THREE from "three";
import { createCanvasTexture, createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function createCompassDialTexture() {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    const c = w / 2;
    ctx.fillStyle = "#f4efe4";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#22252c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c, c, c - 14, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r1 = i % 3 === 0 ? c - 32 : c - 24;
      ctx.lineWidth = i % 9 === 0 ? 4 : i % 3 === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
      ctx.lineTo(c + Math.cos(a) * (c - 14), c + Math.sin(a) * (c - 14));
      ctx.stroke();
    }

    ctx.fillStyle = "#c92a2a";
    ctx.font = "900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", c, 52);

    ctx.fillStyle = "#22252c";
    ctx.font = "800 26px sans-serif";
    ctx.fillText("S", c, h - 52);
    ctx.fillText("E", w - 50, c);
    ctx.fillText("W", 50, c);
  });
}

function buildNeedleHalfGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.045, 0);
  s.lineTo(0, 0.25);
  s.lineTo(0.045, 0);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.014,
    bevelEnabled: false,
  });
}

export const COMPASSES_ITEM = {
  id: "compasses",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["reversed_needle", "no_needle"],
  cellSpacing: { x: 1.2, z: 1.24 },
  contactShadowScale: [1.06, 1.14],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const dialTex = createCompassDialTexture();
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9a944"),
      roughness: 0.22,
      metalness: 0.92,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const dialMat = new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.45,
      metalness: 0.02,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d62828"),
      roughness: 0.28,
      metalness: 0.2,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#eef1f5"),
      roughness: 0.28,
      metalness: 0.2,
    });

    const geometries = {
      caseCyl: new THREE.CylinderGeometry(0.4, 0.41, 0.14, 48),
      bezel: new THREE.TorusGeometry(0.375, 0.032, 14, 48),
      dial: new THREE.CylinderGeometry(0.35, 0.35, 0.02, 44),
      ring: new THREE.TorusGeometry(0.08, 0.018, 10, 24),
      crown: new THREE.CylinderGeometry(0.042, 0.042, 0.06, 16),
      needleHalf: buildNeedleHalfGeo(),
      pin: new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16),
    };

    return makeResourceBundle({
      materials: [brassMat, dialMat, redMat, whiteMat],
      geometries,
      textures: [dialTex],
      extra: { brassMat, dialMat, redMat, whiteMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, brassMat, dialMat, redMat, whiteMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.caseCyl, brassMat);
    body.position.y = 0.07;
    group.add(body);

    const bezel = new THREE.Mesh(geometries.bezel, brassMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.14;
    group.add(bezel);

    const dial = new THREE.Mesh(geometries.dial, dialMat);
    dial.position.y = 0.136;
    group.add(dial);

    const crown = new THREE.Mesh(geometries.crown, brassMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.08, -0.42);
    group.add(crown);

    const ring = new THREE.Mesh(geometries.ring, brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.08, -0.49);
    group.add(ring);

    if (!(isOdd && diffType === "no_needle")) {
      const needlePivot = new THREE.Group();
      const reversed = isOdd && diffType === "reversed_needle";
      needlePivot.position.y = 0.15;
      needlePivot.rotation.y = reversed ? Math.PI : 0;

      const northTip = new THREE.Mesh(geometries.needleHalf, redMat);
      northTip.rotation.y = Math.PI;
      needlePivot.add(northTip);

      const southTip = new THREE.Mesh(geometries.needleHalf, whiteMat);
      needlePivot.add(southTip);

      const pin = new THREE.Mesh(geometries.pin, brassMat);
      pin.position.y = 0.015;
      needlePivot.add(pin);

      group.add(needlePivot);
    }

    return enableShadows(group);
  },
};
