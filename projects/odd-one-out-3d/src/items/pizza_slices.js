import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildCheeseSliceGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.44);
  s.lineTo(0.35, 0.32);
  s.quadraticCurveTo(0, 0.42, -0.35, 0.32);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
}

function buildCrustGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.37, 0.28);
  s.quadraticCurveTo(0, 0.41, 0.37, 0.28);
  s.quadraticCurveTo(0.39, 0.37, 0.34, 0.42);
  s.quadraticCurveTo(0, 0.54, -0.34, 0.42);
  s.quadraticCurveTo(-0.39, 0.37, -0.37, 0.28);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
}

export const PIZZA_SLICES_ITEM = {
  id: "pizza_slices",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_pepperoni", "one_pepperoni"],
  cellSpacing: { x: 1.24, z: 1.26 },
  contactShadowScale: [1.02, 1.22],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const crustMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d99442"),
      roughness: 0.72,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const cheeseMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#fbbf24"),
      roughness: 0.38,
      clearcoat: 0.42,
      roughnessMap: textures.microRoughness,
    });
    const pepMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#b91c1c"),
      roughness: 0.32,
      clearcoat: 0.55,
    });
    const basilMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#15803d"),
      roughness: 0.5,
    });

    const geometries = {
      cheese: buildCheeseSliceGeo(),
      crust: buildCrustGeo(),
      pepperoni: new THREE.CylinderGeometry(0.082, 0.085, 0.024, 24),
      basil: new THREE.SphereGeometry(0.036, 12, 8),
    };
    geometries.basil.scale(1.6, 0.35, 0.9);

    return makeResourceBundle({
      materials: [crustMat, cheeseMat, pepMat, basilMat],
      geometries,
      extra: { crustMat, cheeseMat, pepMat, basilMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, crustMat, cheeseMat, pepMat, basilMat } = resources;
    const group = new THREE.Group();

    const noPep = isOdd && diffType === "no_pepperoni";
    const onePep = isOdd && diffType === "one_pepperoni";

    const cheese = new THREE.Mesh(geometries.cheese, cheeseMat);
    group.add(cheese);

    const crust = new THREE.Mesh(geometries.crust, crustMat);
    group.add(crust);

    const pepCoords = [
      [-0.12, -0.17],
      [0.12, -0.14],
      [0.0, 0.14],
    ];
    const limit = noPep ? 0 : onePep ? 1 : 3;
    for (let i = 0; i < limit; i++) {
      const [px, pz] = pepCoords[i];
      const pep = new THREE.Mesh(geometries.pepperoni, pepMat);
      pep.position.set(px, 0.068, pz);
      group.add(pep);
    }

    for (const [bx, bz, rot] of [
      [0.04, -0.02, 0.4],
      [-0.08, 0.02, -0.6],
    ]) {
      const leaf = new THREE.Mesh(geometries.basil, basilMat);
      leaf.position.set(bx, 0.074, bz);
      leaf.rotation.y = rot;
      group.add(leaf);
    }

    return enableShadows(group);
  },
};
