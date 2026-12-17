import * as THREE from "three";
import { createBeveledBoxGeometry, createCanvasTexture, enableShadows, makeResourceBundle } from "./itemUtils.js";

function createLcdTexture(withDigits = true) {
  return createCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = "#9eb092";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#485442";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    if (withDigits) {
      ctx.fillStyle = "#172014";
      ctx.font = "bold 54px monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("1234.5", w - 18, h / 2 + 2);
    }
  });
}

export const CALCULATORS_ITEM = {
  id: "calculators",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_button", "blank_screen"],
  cellSpacing: { x: 1.2, z: 1.28 },
  contactShadowScale: [0.84, 1.24],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const digitsTex = createLcdTexture(true);
    const blankTex = createLcdTexture(false);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2a2f3a"),
      roughness: 0.3,
      metalness: 0.15,
      clearcoat: 0.65,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const digitsMat = new THREE.MeshStandardMaterial({ map: digitsTex, roughness: 0.35 });
    const blankMat = new THREE.MeshStandardMaterial({ map: blankTex, roughness: 0.35 });
    const keyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce2ec"),
      roughness: 0.35,
      metalness: 0.08,
    });
    const orangeKeyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ea580c"),
      roughness: 0.28,
      metalness: 0.08,
    });

    const screenPlaneGeo = new THREE.PlaneGeometry(0.44, 0.17);
    screenPlaneGeo.rotateX(-Math.PI / 2);

    const geometries = {
      body: createBeveledBoxGeometry(0.56, 0.085, 0.86, 0.06, 0.016),
      screen: screenPlaneGeo,
      key: createBeveledBoxGeometry(0.086, 0.028, 0.082, 0.016, 0.005),
    };

    return makeResourceBundle({
      materials: [bodyMat, digitsMat, blankMat, keyMat, orangeKeyMat],
      geometries,
      textures: [digitsTex, blankTex],
      extra: { bodyMat, digitsMat, blankMat, keyMat, orangeKeyMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, digitsMat, blankMat, keyMat, orangeKeyMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, bodyMat);
    group.add(body);

    const blank = isOdd && diffType === "blank_screen";
    const screen = new THREE.Mesh(geometries.screen, blank ? blankMat : digitsMat);
    screen.position.set(0, 0.087, -0.27);
    group.add(screen);

    const missingBtn = isOdd && diffType === "missing_button";

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (missingBtn && r === 1 && c === 2) continue;
        const isAccent = (r === 0 && c === 0) || (r === 3 && c === 3);
        const key = new THREE.Mesh(geometries.key, isAccent ? orangeKeyMat : keyMat);
        key.position.set(-0.165 + c * 0.11, 0.078, -0.05 + r * 0.115);
        group.add(key);
      }
    }

    return enableShadows(group);
  },
};
