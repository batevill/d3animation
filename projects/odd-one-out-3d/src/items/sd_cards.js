import * as THREE from "three";
import { createBeveledBoxGeometry, createCanvasTexture, createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildSdCardGeo(squareCorner = false) {
  const s = new THREE.Shape();
  s.moveTo(-0.27, -0.35);
  s.lineTo(0.27, -0.35);
  if (squareCorner) {
    s.lineTo(0.27, 0.35);
  } else {
    s.lineTo(0.27, 0.2);
    s.lineTo(0.12, 0.35);
  }
  s.lineTo(-0.27, 0.35);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

function createSdLabelTexture() {
  return createCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, h * 0.42, w, h * 0.58);

    ctx.fillStyle = "#facc15";
    ctx.font = "900 44px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("64 GB", w / 2, 74);

    ctx.fillStyle = "#0f172a";
    ctx.font = "800 32px sans-serif";
    ctx.fillText("SDXC", w / 2, 165);
  });
}

export const SD_CARDS_ITEM = {
  id: "sd_cards",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["square_corner", "no_lock_tab"],
  cellSpacing: { x: 1.2, z: 1.24 },
  contactShadowScale: [0.84, 1.06],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.26,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const labelTex = createSdLabelTexture();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f242d"),
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.45,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.1,
    });
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.4,
      metalness: 0.05,
    });
    const lockMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#facc15"),
      roughness: 0.32,
    });

    const labelGeo = new THREE.PlaneGeometry(0.42, 0.48);
    labelGeo.rotateX(-Math.PI / 2);

    const geometries = {
      cutBody: buildSdCardGeo(false),
      squareBody: buildSdCardGeo(true),
      label: labelGeo,
      lockTab: createBeveledBoxGeometry(0.05, 0.052, 0.11, 0.01, 0.004),
    };

    return makeResourceBundle({
      materials: [bodyMat, labelMat, lockMat],
      geometries,
      textures: [labelTex],
      extra: { bodyMat, labelMat, lockMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, labelMat, lockMat } = resources;
    const group = new THREE.Group();

    const square = isOdd && diffType === "square_corner";
    const noLock = isOdd && diffType === "no_lock_tab";

    const card = new THREE.Mesh(square ? geometries.squareBody : geometries.cutBody, bodyMat);
    group.add(card);

    const label = new THREE.Mesh(geometries.label, labelMat);
    label.position.set(-0.01, 0.077, 0.06);
    group.add(label);

    if (!noLock) {
      const lock = new THREE.Mesh(geometries.lockTab, lockMat);
      lock.position.set(-0.275, 0.012, -0.09);
      group.add(lock);
    }

    return enableShadows(group);
  },
};
