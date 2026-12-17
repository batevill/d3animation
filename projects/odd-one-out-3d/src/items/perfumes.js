import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const PERFUMES_ITEM = {
  id: "perfumes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_cap", "empty_bottle"],
  cellSpacing: { x: 1.2, z: 1.24 },
  contactShadowScale: [0.96, 0.96],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.24,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e8f1f8"),
      roughness: 0.06,
      metalness: 0.02,
      transparent: true,
      opacity: 0.44,
      clearcoat: 1.0,
      envMapIntensity: 1.65,
      side: THREE.DoubleSide,
    });
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e5a238"),
      roughness: 0.1,
      metalness: 0.04,
      transparent: true,
      opacity: 0.85,
      clearcoat: 0.9,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e4b343"),
      roughness: 0.16,
      metalness: 0.95,
      envMapIntensity: 1.55,
    });
    const labelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f7f4ec"),
      roughness: 0.55,
    });

    const geometries = {
      glassBody: createBeveledBoxGeometry(0.56, 0.54, 0.42, 0.08, 0.022),
      liquid: createBeveledBoxGeometry(0.46, 0.4, 0.32, 0.04, 0.014),
      collar: new THREE.CylinderGeometry(0.11, 0.125, 0.075, 28),
      nozzle: new THREE.CylinderGeometry(0.055, 0.055, 0.08, 20),
      cap: createBeveledBoxGeometry(0.28, 0.22, 0.28, 0.05, 0.016),
      label: createBeveledBoxGeometry(0.32, 0.22, 0.015, 0.02, 0.003),
    };

    return makeResourceBundle({
      materials: [glassMat, liquidMat, goldMat, labelMat],
      geometries,
      extra: { glassMat, liquidMat, goldMat, labelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, glassMat, liquidMat, goldMat, labelMat } = resources;
    const outer = new THREE.Group();
    const bottle = new THREE.Group();

    const noCap = isOdd && diffType === "no_cap";
    const empty = isOdd && diffType === "empty_bottle";

    if (!empty) {
      const liq = new THREE.Mesh(geometries.liquid, liquidMat);
      liq.position.y = 0.055;
      bottle.add(liq);
    }

    const glass = new THREE.Mesh(geometries.glassBody, glassMat);
    bottle.add(glass);

    const label = new THREE.Mesh(geometries.label, labelMat);
    label.position.set(0, 0.16, 0.212);
    bottle.add(label);

    const collar = new THREE.Mesh(geometries.collar, goldMat);
    collar.position.y = 0.57;
    bottle.add(collar);

    if (noCap) {
      const nozzle = new THREE.Mesh(geometries.nozzle, goldMat);
      nozzle.position.y = 0.64;
      bottle.add(nozzle);
    } else {
      const cap = new THREE.Mesh(geometries.cap, goldMat);
      cap.position.y = 0.605;
      bottle.add(cap);
    }

    // Tilt slightly forward toward camera so glass bottle + liquid + cap/nozzle show clearly
    bottle.rotation.x = 0.36;
    bottle.position.set(0, 0.08, -0.04);
    outer.add(bottle);
    return enableShadows(outer);
  },
};
