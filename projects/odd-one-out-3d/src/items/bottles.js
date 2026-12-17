import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const BOTTLES_ITEM = {
  id: "bottles",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_cap", "no_label"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.56, 1.72],
  contactShadowRotationY: 0.52,
  contactShadowOpacity: 0.58,
  revealLift: 1.12,
  revealTiltX: 0.16,
  revealSpin: 0.22,

  createSharedResources(textures) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f7a4c"),
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.55,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8b638"),
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.4,
    });
    const labelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f5eedc"),
      roughness: 0.58,
      metalness: 0.02,
    });
    const holeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0c1a12"),
      roughness: 0.8,
    });

    const bodyGeo = createLatheGeometry(
      [
        [0.0, -0.64],
        [0.195, -0.64],
        [0.21, -0.6],
        [0.21, -0.02],
        [0.195, 0.14],
        [0.095, 0.34],
        [0.082, 0.58],
        [0.098, 0.61],
        [0.098, 0.64],
        [0.078, 0.65],
        [0.062, 0.65],
        [0.062, 0.56],
        [0.0, 0.56],
      ],
      40
    );

    const geometries = {
      body: bodyGeo,
      label: new THREE.CylinderGeometry(0.213, 0.213, 0.34, 40, 1, true),
      cap: new THREE.CylinderGeometry(0.105, 0.11, 0.07, 24),
      openHole: new THREE.CylinderGeometry(0.06, 0.06, 0.04, 24),
    };

    return makeResourceBundle({
      materials: [glassMat, capMat, labelMat, holeMat],
      geometries,
      extra: { glassMat, capMat, labelMat, holeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, glassMat, capMat, labelMat, holeMat } = resources;
    const outer = new THREE.Group();
    const bottle = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, glassMat);
    bottle.add(body);

    if (!(isOdd && diffType === "no_label")) {
      const label = new THREE.Mesh(geometries.label, labelMat);
      label.position.y = -0.32;
      bottle.add(label);
    }

    if (isOdd && diffType === "no_cap") {
      const openHole = new THREE.Mesh(geometries.openHole, holeMat);
      openHole.position.y = 0.63;
      bottle.add(openHole);
    } else {
      const cap = new THREE.Mesh(geometries.cap, capMat);
      cap.position.y = 0.645;
      bottle.add(cap);
    }

    bottle.rotation.x = Math.PI / 2;
    bottle.rotation.z = -0.52;
    bottle.position.y = 0.212;
    outer.add(bottle);
    return enableShadows(outer);
  },
};
