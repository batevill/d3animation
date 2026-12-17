import * as THREE from "three";
import { createBeveledBoxGeometry, createCanvasTexture, enableShadows, makeResourceBundle } from "./itemUtils.js";

function createTapeRibbonTexture() {
  return createCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#18181b";
    ctx.fillStyle = "#18181b";
    ctx.font = "bold 20px sans-serif";
    for (let i = 0; i <= 20; i++) {
      const x = 10 + (i / 20) * (w - 20);
      const len = i % 5 === 0 ? 28 : 15;
      ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, len);
      ctx.stroke();
      if (i % 5 === 0 && i > 0) {
        ctx.fillText(String(i), x - 6, 52);
      }
    }
  });
}

export const TAPE_MEASURES_ITEM = {
  id: "tape_measures",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["extended_tape", "no_hook"],
  cellSpacing: { x: 1.24, z: 1.28 },
  contactShadowScale: [1.02, 1.22],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const tapeTex = createTapeRibbonTexture();
    const yellowMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#eab308"),
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.65,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f232c"),
      roughness: 0.72,
      metalness: 0.06,
    });
    const tapeMat = new THREE.MeshStandardMaterial({
      map: tapeTex,
      roughness: 0.35,
      metalness: 0.25,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde3eb"),
      roughness: 0.2,
      metalness: 0.94,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dc2626"),
      roughness: 0.35,
    });

    const geometries = {
      housing: createBeveledBoxGeometry(0.56, 0.24, 0.54, 0.16, 0.03),
      gripWrap: createBeveledBoxGeometry(0.42, 0.255, 0.42, 0.12, 0.02),
      hub: new THREE.CylinderGeometry(0.14, 0.14, 0.26, 28),
      lockBtn: createBeveledBoxGeometry(0.1, 0.06, 0.1, 0.02, 0.008),
      tapeShort: new THREE.BoxGeometry(0.11, 0.016, 0.15),
      tapeLong: new THREE.BoxGeometry(0.54, 0.016, 0.15),
      hook: new THREE.BoxGeometry(0.028, 0.08, 0.145),
    };

    return makeResourceBundle({
      materials: [yellowMat, rubberMat, tapeMat, steelMat, redMat],
      geometries,
      textures: [tapeTex],
      extra: { yellowMat, rubberMat, tapeMat, steelMat, redMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, yellowMat, rubberMat, tapeMat, steelMat, redMat } = resources;
    const group = new THREE.Group();

    const extended = isOdd && diffType === "extended_tape";
    const noHook = isOdd && diffType === "no_hook";

    const housing = new THREE.Mesh(geometries.housing, yellowMat);
    housing.position.x = -0.14;
    group.add(housing);

    const grip = new THREE.Mesh(geometries.gripWrap, rubberMat);
    grip.position.set(-0.22, 0, -0.04);
    group.add(grip);

    const hub = new THREE.Mesh(geometries.hub, rubberMat);
    hub.position.set(-0.14, 0.13, 0);
    group.add(hub);

    const lock = new THREE.Mesh(geometries.lockBtn, redMat);
    lock.position.set(0.08, 0.18, -0.2);
    group.add(lock);

    const tapeLen = extended ? 0.54 : 0.11;
    const tapeX = extended ? 0.3 : 0.095;
    const tape = new THREE.Mesh(extended ? geometries.tapeLong : geometries.tapeShort, tapeMat);
    tape.position.set(tapeX, 0.035, 0.16);
    group.add(tape);

    if (!noHook) {
      const hook = new THREE.Mesh(geometries.hook, steelMat);
      hook.position.set(tapeX + tapeLen * 0.5 + 0.01, 0.05, 0.16);
      group.add(hook);
    }

    return enableShadows(group);
  },
};
