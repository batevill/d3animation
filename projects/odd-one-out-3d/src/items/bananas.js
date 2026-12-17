import * as THREE from "three";
import { createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildBananaBodyGeo() {
  const pts = [
    [-0.36, 0.14, -0.34],
    [-0.08, 0.11, -0.14],
    [0.14, 0.11, 0.1],
    [0.34, 0.16, 0.36],
  ];
  const geo = createTubeGeometry(pts, 0.135, 32, 16, false);
  const pos = geo.attributes.position;
  // Taper ends smoothly toward stem & blossom tip
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 0.28) {
      const factor = Math.max(0.28, 1 - (dist - 0.28) * 2.1);
      pos.setY(i, 0.12 + (pos.getY(i) - 0.12) * factor);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export const BANANAS_ITEM = {
  id: "bananas",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["reversed_curve", "peeled"],
  cellSpacing: { x: 1.24, z: 1.3 },
  contactShadowScale: [0.85, 1.48],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 0.96,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const peelMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f5c722"),
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.45,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.0,
    });
    const fruitMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fbf3d5"),
      roughness: 0.6,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4f3318"),
      roughness: 0.85,
    });

    const peelPetalGeo = createTubeGeometry(
      [
        [0, 0, 0],
        [0.08, 0.04, -0.06],
        [0.14, -0.04, -0.14],
      ],
      0.032,
      12,
      8
    );

    const geometries = {
      body: buildBananaBodyGeo(),
      stem: new THREE.CylinderGeometry(0.038, 0.055, 0.15, 12),
      blossomTip: new THREE.SphereGeometry(0.045, 12, 10),
      exposedFruit: new THREE.CapsuleGeometry(0.072, 0.16, 6, 14),
      peelPetal: peelPetalGeo,
    };

    return makeResourceBundle({
      materials: [peelMat, fruitMat, tipMat],
      geometries,
      extra: { peelMat, fruitMat, tipMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, peelMat, fruitMat, tipMat } = resources;
    const group = new THREE.Group();

    const reversed = isOdd && diffType === "reversed_curve";
    const peeled = isOdd && diffType === "peeled";

    const bGroup = new THREE.Group();
    if (reversed) bGroup.rotation.y = Math.PI;

    const body = new THREE.Mesh(geometries.body, peelMat);
    bGroup.add(body);

    const tip = new THREE.Mesh(geometries.blossomTip, tipMat);
    tip.position.set(0.36, 0.16, 0.38);
    bGroup.add(tip);

    if (peeled) {
      const fruit = new THREE.Mesh(geometries.exposedFruit, fruitMat);
      fruit.rotation.x = Math.PI / 2;
      fruit.rotation.z = -0.78;
      fruit.position.set(-0.36, 0.16, -0.34);
      bGroup.add(fruit);

      for (const rotY of [-0.5, 0.8, 2.1]) {
        const petal = new THREE.Mesh(geometries.peelPetal, peelMat);
        petal.position.set(-0.28, 0.15, -0.26);
        petal.rotation.y = rotY;
        bGroup.add(petal);
      }
    } else {
      const stem = new THREE.Mesh(geometries.stem, tipMat);
      stem.rotation.x = Math.PI / 2;
      stem.rotation.z = -0.78;
      stem.position.set(-0.39, 0.16, -0.37);
      bGroup.add(stem);
    }

    group.add(bGroup);
    return enableShadows(group);
  },
};
