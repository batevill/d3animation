import * as THREE from "three";
import { createFlatExtrudeGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildCherryLeafGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.14, 0.1, 0.28, 0.01);
  s.quadraticCurveTo(0.14, -0.1, 0, 0);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
  });
}

export const CHERRIES_ITEM = {
  id: "cherries",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["single_cherry", "no_leaf"],
  cellSpacing: { x: 1.24, z: 1.26 },
  contactShadowScale: [1.14, 1.08],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.96,
  revealTiltX: 0.26,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const berryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#9e1123"),
      roughness: 0.1,
      metalness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4d7c0f"),
      roughness: 0.58,
    });
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2b9348"),
      roughness: 0.34,
      clearcoat: 0.45,
    });

    const stemLeftGeo = createTubeGeometry(
      [
        [-0.2, 0.34, 0.08],
        [-0.14, 0.62, -0.04],
        [0.0, 0.88, -0.18],
      ],
      0.02,
      18,
      8
    );

    const stemRightGeo = createTubeGeometry(
      [
        [0.2, 0.34, 0.14],
        [0.14, 0.62, -0.02],
        [0.0, 0.88, -0.18],
      ],
      0.02,
      18,
      8
    );

    const geometries = {
      berry: new THREE.SphereGeometry(0.225, 32, 24),
      stemLeft: stemLeftGeo,
      stemRight: stemRightGeo,
      leaf: buildCherryLeafGeo(),
      knot: new THREE.SphereGeometry(0.032, 12, 10),
    };

    return makeResourceBundle({
      materials: [berryMat, stemMat, leafMat],
      geometries,
      extra: { berryMat, stemMat, leafMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, berryMat, stemMat, leafMat } = resources;
    const outer = new THREE.Group();
    const pair = new THREE.Group();

    const single = isOdd && diffType === "single_cherry";
    const noLeaf = isOdd && diffType === "no_leaf";

    const bLeft = new THREE.Mesh(geometries.berry, berryMat);
    bLeft.position.set(single ? 0 : -0.21, 0.21, 0.08);
    pair.add(bLeft);

    const sLeft = new THREE.Mesh(geometries.stemLeft, stemMat);
    if (single) sLeft.position.x = 0.21;
    pair.add(sLeft);

    if (!single) {
      const bRight = new THREE.Mesh(geometries.berry, berryMat);
      bRight.position.set(0.21, 0.21, 0.14);
      pair.add(bRight);

      const sRight = new THREE.Mesh(geometries.stemRight, stemMat);
      pair.add(sRight);
    }

    const knot = new THREE.Mesh(geometries.knot, stemMat);
    knot.position.set(single ? 0.21 : 0, 0.88, -0.18);
    pair.add(knot);

    if (!noLeaf) {
      const leaf = new THREE.Mesh(geometries.leaf, leafMat);
      leaf.position.set(single ? 0.21 : 0, 0.87, -0.18);
      leaf.rotation.y = -0.35;
      leaf.rotation.x = 0.25;
      pair.add(leaf);
    }

    // Tilt gracefully forward toward camera so twin berries + tall arched stems + leaf show clearly
    pair.rotation.x = 0.45;
    pair.position.set(0, 0.06, -0.06);
    outer.add(pair);
    return enableShadows(outer);
  },
};
