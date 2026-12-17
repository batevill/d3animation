import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

const PIPS = {
  4: [
    [-0.1, -0.11],
    [0.1, -0.11],
    [-0.1, 0.11],
    [0.1, 0.11],
  ],
  5: [
    [-0.1, -0.11],
    [0.1, -0.11],
    [0, 0],
    [-0.1, 0.11],
    [0.1, 0.11],
  ],
};

export const DOMINOES_ITEM = {
  id: "dominoes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["blank_half", "no_divider"],
  cellSpacing: { x: 1.2, z: 1.28 },
  contactShadowScale: [0.76, 1.32],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const ivoryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f3ede0"),
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });
    const pipMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181a20"),
      roughness: 0.32,
      metalness: 0.15,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfb046"),
      roughness: 0.22,
      metalness: 0.92,
    });

    const geometries = {
      tile: createBeveledBoxGeometry(0.48, 0.135, 0.94, 0.055, 0.02),
      divider: new THREE.BoxGeometry(0.4, 0.014, 0.024),
      pip: new THREE.CylinderGeometry(0.038, 0.038, 0.014, 20),
    };

    return makeResourceBundle({
      materials: [ivoryMat, pipMat, brassMat],
      geometries,
      extra: { ivoryMat, pipMat, brassMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, ivoryMat, pipMat, brassMat } = resources;
    const group = new THREE.Group();

    const tile = new THREE.Mesh(geometries.tile, ivoryMat);
    group.add(tile);

    const blankHalf = isOdd && diffType === "blank_half";
    const noDivider = isOdd && diffType === "no_divider";

    if (!noDivider) {
      const div = new THREE.Mesh(geometries.divider, brassMat);
      div.position.y = 0.134;
      group.add(div);
    }

    if (!blankHalf) {
      for (const [px, pz] of PIPS[5]) {
        const pip = new THREE.Mesh(geometries.pip, pipMat);
        pip.position.set(px, 0.134, -0.22 + pz);
        group.add(pip);
      }
    }

    for (const [px, pz] of PIPS[4]) {
      const pip = new THREE.Mesh(geometries.pip, pipMat);
      pip.position.set(px, 0.134, 0.22 + pz);
      group.add(pip);
    }

    return enableShadows(group);
  },
};
