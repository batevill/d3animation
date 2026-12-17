import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildShoeSoleGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.14, 0.44);
  s.quadraticCurveTo(0.16, 0.48, 0.18, 0.12);
  s.lineTo(0.19, -0.28);
  s.quadraticCurveTo(0.18, -0.48, 0.0, -0.48);
  s.quadraticCurveTo(-0.18, -0.48, -0.18, -0.25);
  s.lineTo(-0.17, 0.18);
  s.quadraticCurveTo(-0.18, 0.4, -0.14, 0.44);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 16,
  });
}

export const SNEAKERS_ITEM = {
  id: "sneakers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_laces", "no_tongue"],
  cellSpacing: { x: 1.24, z: 1.3 },
  contactShadowScale: [0.68, 1.36],
  contactShadowRotationY: 0.35,
  contactShadowOpacity: 0.62,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const upperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.65,
      metalness: 0.04,
      roughnessMap: textures.microRoughness,
    });
    const soleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f5f5f4"),
      roughness: 0.4,
      clearcoat: 0.3,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f242c"),
      roughness: 0.85,
    });

    const toeCapGeo = new THREE.SphereGeometry(0.175, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    toeCapGeo.scale(1.0, 0.72, 1.35);

    const upperBodyGeo = new THREE.SphereGeometry(0.19, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    upperBodyGeo.scale(0.96, 1.18, 1.9);

    const geometries = {
      sole: buildShoeSoleGeo(),
      toeCap: toeCapGeo,
      upperBody: upperBodyGeo,
      collarHole: new THREE.CylinderGeometry(0.115, 0.105, 0.06, 20),
      tongue: new THREE.BoxGeometry(0.16, 0.032, 0.22),
      lace: new THREE.CapsuleGeometry(0.016, 0.135, 4, 8),
    };

    return makeResourceBundle({
      materials: [upperMat, soleMat, innerMat],
      geometries,
      extra: { upperMat, soleMat, innerMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, upperMat, soleMat, innerMat } = resources;
    const group = new THREE.Group();

    const noLaces = isOdd && diffType === "no_laces";
    const noTongue = isOdd && diffType === "no_tongue";

    const sole = new THREE.Mesh(geometries.sole, soleMat);
    group.add(sole);

    const upper = new THREE.Mesh(geometries.upperBody, upperMat);
    upper.position.set(0, 0.085, 0.04);
    group.add(upper);

    const toe = new THREE.Mesh(geometries.toeCap, soleMat);
    toe.position.set(0, 0.095, 0.27);
    group.add(toe);

    const hole = new THREE.Mesh(geometries.collarHole, innerMat);
    hole.position.set(0, 0.27, -0.18);
    group.add(hole);

    if (!noTongue) {
      const tongue = new THREE.Mesh(geometries.tongue, soleMat);
      tongue.position.set(0, 0.265, -0.04);
      tongue.rotation.x = 0.42;
      group.add(tongue);
    }

    if (!noLaces) {
      for (let i = 0; i < 4; i++) {
        const z = -0.02 + i * 0.065;
        const y = 0.285 - i * 0.024;
        const lace = new THREE.Mesh(geometries.lace, soleMat);
        lace.rotation.z = Math.PI / 2;
        lace.position.set(0, y, z);
        group.add(lace);
      }
    }

    group.rotation.y = -0.35;
    return enableShadows(group);
  },
};
