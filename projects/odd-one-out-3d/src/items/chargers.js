import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const CHARGERS_ITEM = {
  id: "chargers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_prong", "no_port"],
  cellSpacing: { x: 1.2, z: 1.24 },
  contactShadowScale: [0.95, 1.15],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.6,
  revealLift: 0.94,
  revealTiltX: 0.25,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const plasticMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f3f5f8"),
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde2ea"),
      roughness: 0.14,
      metalness: 0.96,
      envMapIntensity: 1.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1a1e26"),
      roughness: 0.55,
    });

    const geometries = {
      cube: createBeveledBoxGeometry(0.46, 0.38, 0.48, 0.08, 0.024),
      baseCollar: createBeveledBoxGeometry(0.38, 0.08, 0.26, 0.09, 0.015),
      prongShaft: new THREE.CylinderGeometry(0.026, 0.026, 0.28, 18),
      prongTip: new THREE.SphereGeometry(0.028, 16, 12),
      prongSleeve: new THREE.CylinderGeometry(0.032, 0.032, 0.12, 18),
      usbPort: createBeveledBoxGeometry(0.18, 0.06, 0.04, 0.018, 0.004),
    };

    return makeResourceBundle({
      materials: [plasticMat, chromeMat, darkMat],
      geometries,
      extra: { plasticMat, chromeMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, plasticMat, chromeMat, darkMat } = resources;
    const outer = new THREE.Group();
    const block = new THREE.Group();

    const cube = new THREE.Mesh(geometries.cube, plasticMat);
    block.add(cube);

    const collar = new THREE.Mesh(geometries.baseCollar, plasticMat);
    collar.position.set(0, 0.36, 0);
    block.add(collar);

    const missingProng = isOdd && diffType === "missing_prong";
    const prongXs = missingProng ? [-0.11] : [-0.11, 0.11];
    for (const px of prongXs) {
      const sleeve = new THREE.Mesh(geometries.prongSleeve, darkMat);
      sleeve.position.set(px, 0.49, 0);
      block.add(sleeve);

      const prong = new THREE.Mesh(geometries.prongShaft, chromeMat);
      prong.position.set(px, 0.58, 0);
      block.add(prong);

      const tip = new THREE.Mesh(geometries.prongTip, chromeMat);
      tip.position.set(px, 0.72, 0);
      block.add(tip);
    }

    if (!(isOdd && diffType === "no_port")) {
      const port = new THREE.Mesh(geometries.usbPort, darkMat);
      port.position.set(0, 0.17, 0.232);
      block.add(port);
    }

    // Tilt slightly forward toward camera so both prongs and USB port face are unmistakably visible
    block.rotation.x = 0.58;
    block.rotation.y = -0.22;
    block.position.set(0, 0.11, -0.08);
    outer.add(block);
    return enableShadows(outer);
  },
};
