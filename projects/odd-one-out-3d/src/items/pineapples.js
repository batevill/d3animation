import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildCrownLeafGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.055, 0);
  s.quadraticCurveTo(-0.04, 0.22, 0, 0.36);
  s.quadraticCurveTo(0.04, 0.22, 0.055, 0);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: false,
  });
}

export const PINEAPPLES_ITEM = {
  id: "pineapples",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_crown", "sparse_crown"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.85, 1.38],
  contactShadowRotationY: 0.38,
  contactShadowOpacity: 0.62,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d97706"),
      roughness: 0.62,
      metalness: 0.04,
      roughnessMap: textures.microRoughness,
    });
    const scaleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f59e0b"),
      roughness: 0.52,
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#15803d"),
      roughness: 0.45,
      metalness: 0.03,
    });

    const bodyGeo = new THREE.SphereGeometry(0.28, 28, 20);
    bodyGeo.scale(0.92, 1.26, 0.92);

    const geometries = {
      body: bodyGeo,
      scaleBump: new THREE.OctahedronGeometry(0.058, 0),
      leaf: buildCrownLeafGeo(),
    };

    return makeResourceBundle({
      materials: [bodyMat, scaleMat, crownMat],
      geometries,
      extra: { bodyMat, scaleMat, crownMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, scaleMat, crownMat } = resources;
    const outer = new THREE.Group();
    const pine = new THREE.Group();

    const noCrown = isOdd && diffType === "no_crown";
    const sparse = isOdd && diffType === "sparse_crown";

    const body = new THREE.Mesh(geometries.body, bodyMat);
    pine.add(body);

    for (let r = -2; r <= 2; r++) {
      const y = r * 0.11;
      const ringR = Math.sqrt(Math.max(0.15, 1 - (y / 0.35) ** 2)) * 0.25;
      const count = 8;
      for (let c = 0; c < count; c++) {
        const a = ((c + (r % 2 === 0 ? 0 : 0.5)) / count) * Math.PI * 2;
        const bump = new THREE.Mesh(geometries.scaleBump, scaleMat);
        bump.position.set(Math.cos(a) * ringR, y, Math.sin(a) * ringR);
        pine.add(bump);
      }
    }

    if (!noCrown) {
      const leafCount = sparse ? 3 : 10;
      for (let i = 0; i < leafCount; i++) {
        const a = (i / leafCount) * Math.PI * 2;
        const leaf = new THREE.Mesh(geometries.leaf, crownMat);
        const tier = i % 2 === 0 ? 0.55 : 0.85;
        leaf.position.set(0, 0.31, 0);
        leaf.rotation.y = a;
        leaf.rotation.x = -Math.PI / 2 + tier;
        if (sparse) leaf.scale.setScalar(0.65);
        pine.add(leaf);
      }
    }

    // Lie diagonally tilted so golden diamond body AND lush spiky green crown are completely clear
    pine.rotation.x = Math.PI * 0.38;
    pine.rotation.z = -0.38;
    pine.position.set(0, 0.26, 0.08);
    outer.add(pine);
    return enableShadows(outer);
  },
};
