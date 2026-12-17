import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows } from "./itemUtils.js";

export const LEGO_ITEM = {
  id: "lego",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["three_studs", "two_studs"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.1, 1.1],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.9,
  revealTiltX: 0.34,
  revealSpin: 0.38,

  createSharedResources(textures) {
    const absMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e09f1f"), // Classic bright LEGO amber-yellow ABS plastic
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.9,
      clearcoatRoughness: 0.09,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });

    const geometries = {
      brick: createBeveledBoxGeometry(0.76, 0.44, 0.76, 0.036, 0.015),
      stud: new THREE.CylinderGeometry(0.118, 0.122, 0.11, 28),
      studCap: new THREE.CylinderGeometry(0.102, 0.118, 0.016, 28),
    };

    return {
      materials: [absMaterial],
      absMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        absMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, absMaterial } = resources;
    const group = new THREE.Group();

    const brick = new THREE.Mesh(geometries.brick, absMaterial);
    group.add(brick);

    const studCoords = [
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ];
    let limit = 4;
    if (isOdd && diffType === "three_studs") limit = 3;
    else if (isOdd && diffType === "two_studs") limit = 2;

    for (let i = 0; i < limit; i++) {
      const [sx, sz] = studCoords[i];
      const stud = new THREE.Mesh(geometries.stud, absMaterial);
      stud.position.set(sx, 0.49, sz);
      group.add(stud);

      const cap = new THREE.Mesh(geometries.studCap, absMaterial);
      cap.position.set(sx, 0.553, sz);
      group.add(cap);
    }

    return enableShadows(group);
  },
};
