import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildNum8Geo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.44);
  s.bezierCurveTo(0.24, -0.44, 0.29, -0.22, 0.22, -0.08);
  s.quadraticCurveTo(0.15, 0.0, 0.21, 0.09);
  s.bezierCurveTo(0.27, 0.22, 0.22, 0.44, 0, 0.44);
  s.bezierCurveTo(-0.22, 0.44, -0.27, 0.22, -0.21, 0.09);
  s.quadraticCurveTo(-0.15, 0.0, -0.22, -0.08);
  s.bezierCurveTo(-0.29, -0.22, -0.24, -0.44, 0, -0.44);
  s.closePath();

  const hTop = new THREE.Path();
  hTop.absarc(0, 0.215, 0.1, 0, Math.PI * 2, true);
  s.holes.push(hTop);

  const hBot = new THREE.Path();
  hBot.absarc(0, -0.205, 0.112, 0, Math.PI * 2, true);
  s.holes.push(hBot);

  return createFlatExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 24,
  });
}

function buildNum3Geo() {
  const s = new THREE.Shape();
  s.moveTo(-0.21, 0.26);
  s.bezierCurveTo(-0.16, 0.41, 0.0, 0.44, 0.04, 0.44);
  s.bezierCurveTo(0.24, 0.44, 0.28, 0.24, 0.21, 0.09);
  s.quadraticCurveTo(0.15, 0.01, 0.23, -0.08);
  s.bezierCurveTo(0.3, -0.22, 0.24, -0.44, 0.0, -0.44);
  s.bezierCurveTo(-0.14, -0.44, -0.23, -0.36, -0.25, -0.24);
  s.lineTo(-0.13, -0.19);
  s.bezierCurveTo(-0.1, -0.29, -0.04, -0.31, 0.02, -0.31);
  s.bezierCurveTo(0.11, -0.31, 0.14, -0.19, 0.09, -0.11);
  s.quadraticCurveTo(0.04, -0.05, -0.06, -0.05);
  s.lineTo(-0.06, 0.06);
  s.quadraticCurveTo(0.04, 0.06, 0.08, 0.12);
  s.bezierCurveTo(0.13, 0.19, 0.1, 0.31, 0.01, 0.31);
  s.bezierCurveTo(-0.05, 0.31, -0.09, 0.28, -0.11, 0.2);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 24,
  });
}

function buildNum6Geo() {
  const s = new THREE.Shape();
  s.moveTo(0.18, 0.29);
  s.bezierCurveTo(0.12, 0.41, 0.0, 0.44, -0.04, 0.44);
  s.bezierCurveTo(-0.24, 0.44, -0.29, 0.18, -0.27, -0.14);
  s.bezierCurveTo(-0.25, -0.36, -0.14, -0.44, 0.01, -0.44);
  s.bezierCurveTo(0.22, -0.44, 0.28, -0.25, 0.25, -0.09);
  s.bezierCurveTo(0.22, 0.05, 0.1, 0.11, -0.02, 0.1);
  s.quadraticCurveTo(-0.08, 0.09, -0.13, 0.05);
  s.bezierCurveTo(-0.13, 0.22, -0.06, 0.31, 0.03, 0.31);
  s.quadraticCurveTo(0.08, 0.31, 0.11, 0.24);
  s.closePath();

  const h = new THREE.Path();
  h.absarc(0.0, -0.18, 0.11, 0, Math.PI * 2, true);
  s.holes.push(h);

  return createFlatExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 24,
  });
}

export const NUMBERS_3D_ITEM = {
  id: "numbers_3d",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["three_in_eights", "nine_in_sixes"],
  cellSpacing: { x: 1.06, z: 1.1 },
  contactShadowScale: [0.85, 1.08],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const numMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0ea5e9"),
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.4,
    });

    const geometries = {
      num8: buildNum8Geo(),
      num3: buildNum3Geo(),
      num6: buildNum6Geo(),
    };

    return makeResourceBundle({
      materials: [numMat],
      geometries,
      extra: { numMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, numMat } = resources;
    const group = new THREE.Group();

    let geo = geometries.num8;
    let rotY = 0;

    if (diffType === "nine_in_sixes") {
      geo = geometries.num6;
      if (isOdd) rotY = Math.PI;
    } else {
      geo = isOdd ? geometries.num3 : geometries.num8;
    }

    const mesh = new THREE.Mesh(geo, numMat);
    mesh.rotation.y = rotY;
    group.add(mesh);

    return enableShadows(group);
  },
};
