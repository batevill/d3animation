import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const STAPLERS_ITEM = {
  id: "staplers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_top", "no_anvil"],
  cellSpacing: { x: 1.2, z: 1.3 },
  contactShadowScale: [0.58, 1.32],
  contactShadowRotationY: -0.45,
  contactShadowOpacity: 0.62,
  revealLift: 0.98,
  revealTiltX: 0.24,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#232730"),
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e3e8ee"),
      roughness: 0.18,
      metalness: 0.95,
      envMapIntensity: 1.45,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.3,
      metalness: 0.05,
      clearcoat: 0.7,
    });

    const geometries = {
      base: createBeveledBoxGeometry(0.28, 0.075, 0.92, 0.04, 0.015),
      anvil: createBeveledBoxGeometry(0.2, 0.025, 0.22, 0.02, 0.006),
      magazine: createBeveledBoxGeometry(0.18, 0.085, 0.78, 0.02, 0.008),
      arm: createBeveledBoxGeometry(0.24, 0.11, 0.86, 0.05, 0.022),
      hinge: new THREE.CylinderGeometry(0.048, 0.048, 0.25, 20),
      gripPad: createBeveledBoxGeometry(0.2, 0.024, 0.28, 0.03, 0.008),
    };

    return makeResourceBundle({
      materials: [bodyMat, chromeMat, accentMat],
      geometries,
      extra: { bodyMat, chromeMat, accentMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, chromeMat, accentMat } = resources;
    const group = new THREE.Group();

    const base = new THREE.Mesh(geometries.base, bodyMat);
    group.add(base);

    if (!(isOdd && diffType === "no_anvil")) {
      const anvil = new THREE.Mesh(geometries.anvil, chromeMat);
      anvil.position.set(0, 0.068, 0.31);
      group.add(anvil);
    }

    const magazine = new THREE.Mesh(geometries.magazine, chromeMat);
    magazine.position.set(0, 0.072, 0.02);
    group.add(magazine);

    const hinge = new THREE.Mesh(geometries.hinge, chromeMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, 0.14, -0.38);
    group.add(hinge);

    const armPivot = new THREE.Group();
    armPivot.position.set(0, 0.14, -0.38);
    const openTop = isOdd && diffType === "open_top";
    armPivot.rotation.x = openTop ? -0.58 : 0.0;

    const arm = new THREE.Mesh(geometries.arm, bodyMat);
    arm.position.set(0, 0.02, 0.41);
    armPivot.add(arm);

    const gripPad = new THREE.Mesh(geometries.gripPad, accentMat);
    gripPad.position.set(0, 0.125, 0.65);
    armPivot.add(gripPad);

    group.add(armPivot);
    group.rotation.y = 0.52;
    return enableShadows(group);
  },
};
