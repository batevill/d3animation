import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows } from "./itemUtils.js";

const PIP_LAYOUTS = {
  1: [[0, 0]],
  2: [[-0.17, -0.17], [0.17, 0.17]],
  3: [[-0.17, -0.17], [0, 0], [0.17, 0.17]],
  4: [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]],
  5: [[-0.17, -0.17], [0.17, -0.17], [0, 0], [-0.17, 0.17], [0.17, 0.17]],
  6: [[-0.17, -0.19], [0.17, -0.19], [-0.17, 0], [0.17, 0], [-0.17, 0.19], [0.17, 0.19]],
};

export const DICE_ITEM = {
  id: "dice",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["blank_top", "six_dots"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.05, 1.05],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.68,
  revealLift: 0.92,
  revealTiltX: 0.26,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const ivoryMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f1eadc"), // Classic glossy ivory casino die
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });

    const pipMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#18191e"),
      roughness: 0.35,
      metalness: 0.15,
    });

    const geometries = {
      cube: createBeveledBoxGeometry(0.72, 0.72, 0.72, 0.11, 0.048),
      pip: new THREE.CylinderGeometry(0.058, 0.058, 0.018, 24),
    };

    return {
      materials: [ivoryMaterial, pipMaterial],
      ivoryMaterial,
      pipMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        ivoryMaterial.dispose();
        pipMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, ivoryMaterial, pipMaterial } = resources;
    const group = new THREE.Group();

    const cube = new THREE.Mesh(geometries.cube, ivoryMaterial);
    group.add(cube);

    // Top face pips (5 normally; blank_top = 0, six_dots = 6)
    let topCount = 5;
    if (isOdd && diffType === "blank_top") topCount = 0;
    else if (isOdd && diffType === "six_dots") topCount = 6;

    if (topCount > 0) {
      for (const [px, pz] of PIP_LAYOUTS[topCount]) {
        const pip = new THREE.Mesh(geometries.pip, pipMaterial);
        pip.position.set(px, 0.718, pz);
        group.add(pip);
      }
    }

    // Front face (+Z) shows 3 pips for rich 3D visual depth from macro overhead angle
    for (const [px, py] of PIP_LAYOUTS[3]) {
      const pip = new THREE.Mesh(geometries.pip, pipMaterial);
      pip.rotation.x = Math.PI / 2;
      pip.position.set(px, 0.36 + py, 0.358);
      group.add(pip);
    }

    return enableShadows(group);
  },
};
