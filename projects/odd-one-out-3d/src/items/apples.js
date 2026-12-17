import * as THREE from "three";
import { createFlatExtrudeGeometry, createLatheGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildLeafGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.11, 0.08, 0.24, 0.02);
  s.quadraticCurveTo(0.12, -0.09, 0, 0);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
  });
}

export const APPLES_ITEM = {
  id: "apples",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_leaf", "no_stem"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.02, 1.02],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c81d25"),
      roughness: 0.38,
      metalness: 0.01,
      clearcoat: 0.15,
      clearcoatRoughness: 0.28,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.45,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#5c3a1e"),
      roughness: 0.78,
    });
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2b9348"),
      roughness: 0.36,
      clearcoat: 0.4,
    });

    const appleGeo = createLatheGeometry(
      [
        [0.0, 0.04],
        [0.14, 0.0],
        [0.29, 0.07],
        [0.39, 0.25],
        [0.41, 0.46],
        [0.34, 0.62],
        [0.18, 0.68],
        [0.07, 0.61],
        [0.0, 0.56],
      ],
      48
    );

    const stemGeo = createTubeGeometry(
      [
        [0.0, 0.56, 0.0],
        [0.015, 0.69, -0.01],
        [0.055, 0.79, -0.03],
      ],
      0.024,
      14,
      8
    );

    const geometries = {
      apple: appleGeo,
      stem: stemGeo,
      leaf: buildLeafGeo(),
    };

    return makeResourceBundle({
      materials: [skinMat, stemMat, leafMat],
      geometries,
      extra: { skinMat, stemMat, leafMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, skinMat, stemMat, leafMat } = resources;
    const group = new THREE.Group();

    const noLeaf = isOdd && diffType === "no_leaf";
    const noStem = isOdd && diffType === "no_stem";

    const apple = new THREE.Mesh(geometries.apple, skinMat);
    group.add(apple);

    if (!noStem) {
      const stem = new THREE.Mesh(geometries.stem, stemMat);
      group.add(stem);

      if (!noLeaf) {
        const leaf = new THREE.Mesh(geometries.leaf, leafMat);
        leaf.position.set(0.03, 0.71, -0.01);
        leaf.rotation.y = -0.35;
        leaf.rotation.z = 0.18;
        group.add(leaf);
      }
    }

    group.rotation.x = 0.52;
    group.position.set(0, 0.08, -0.08);
    return enableShadows(group);
  },
};
