import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const TOOTHBRUSHES_ITEM = {
  id: "toothbrushes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_bristles", "short_head"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.38, 1.78],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.48,
  revealLift: 1.04,
  revealTiltX: 0.18,
  revealSpin: 0.24,

  createSharedResources(textures) {
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f4f6f9"),
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const gripMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0d9488"),
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.25,
    });
    const whiteBristleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f8fafc"),
      roughness: 0.72,
    });
    const blueBristleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0284c7"),
      roughness: 0.72,
    });

    const geometries = {
      handle: createBeveledBoxGeometry(0.11, 0.065, 0.84, 0.045, 0.015),
      grip: createBeveledBoxGeometry(0.118, 0.072, 0.46, 0.045, 0.015),
      neck: createBeveledBoxGeometry(0.065, 0.048, 0.34, 0.02, 0.01),
      head: createBeveledBoxGeometry(0.15, 0.055, 0.3, 0.065, 0.015),
      tuft: new THREE.CylinderGeometry(0.018, 0.02, 0.125, 10),
    };

    return makeResourceBundle({
      materials: [handleMat, gripMat, whiteBristleMat, blueBristleMat],
      geometries,
      extra: { handleMat, gripMat, whiteBristleMat, blueBristleMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, handleMat, gripMat, whiteBristleMat, blueBristleMat } = resources;
    const group = new THREE.Group();

    const handle = new THREE.Mesh(geometries.handle, handleMat);
    handle.position.set(0, 0, 0.26);
    group.add(handle);

    const grip = new THREE.Mesh(geometries.grip, gripMat);
    grip.position.set(0, 0, 0.34);
    group.add(grip);

    const neck = new THREE.Mesh(geometries.neck, handleMat);
    neck.position.set(0, 0.008, -0.26);
    group.add(neck);

    const head = new THREE.Mesh(geometries.head, handleMat);
    head.position.set(0, 0.005, -0.49);
    group.add(head);

    const noBristles = isOdd && diffType === "no_bristles";
    const shortHead = isOdd && diffType === "short_head";

    if (!noBristles) {
      const rowCount = shortHead ? 3 : 6;
      for (let r = 0; r < rowCount; r++) {
        const z = -0.39 - r * 0.042;
        const isBlue = r === 0 || r === 5;
        for (const bx of [-0.04, 0, 0.04]) {
          const tuft = new THREE.Mesh(geometries.tuft, isBlue ? blueBristleMat : whiteBristleMat);
          tuft.position.set(bx, 0.115, z);
          group.add(tuft);
        }
      }
    }

    group.rotation.y = -0.54;
    return enableShadows(group);
  },
};
