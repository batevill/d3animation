import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildSockShapeGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.15, 0.42);
  s.lineTo(0.12, 0.42);
  s.lineTo(0.12, 0.04);
  s.quadraticCurveTo(0.14, -0.08, 0.34, -0.14);
  s.quadraticCurveTo(0.46, -0.21, 0.44, -0.32);
  s.quadraticCurveTo(0.4, -0.42, 0.24, -0.42);
  s.lineTo(-0.1, -0.4);
  s.quadraticCurveTo(-0.22, -0.38, -0.21, -0.22);
  s.lineTo(-0.15, 0.42);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 16,
  });
}

export const SOCKS_ITEM = {
  id: "socks",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["holed_toe", "plain_cuff"],
  cellSpacing: { x: 1.24, z: 1.26 },
  contactShadowScale: [0.95, 1.24],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.6,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const knitMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f3ede2"),
      roughness: 0.86,
      metalness: 0.01,
      roughnessMap: textures.microRoughness,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.8,
    });
    const navyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1e3a8a"),
      roughness: 0.8,
    });
    const holeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181512"),
      roughness: 0.9,
    });

    const geometries = {
      sock: buildSockShapeGeo(),
      cuffBand: new THREE.BoxGeometry(0.32, 0.145, 0.055),
      heelPatch: new THREE.SphereGeometry(0.145, 20, 14),
      toePatch: new THREE.SphereGeometry(0.135, 20, 14),
      holePatch: new THREE.CylinderGeometry(0.068, 0.068, 0.045, 20),
    };
    geometries.heelPatch.scale(1.0, 0.56, 1.0);
    geometries.toePatch.scale(1.1, 0.56, 1.0);

    return makeResourceBundle({
      materials: [knitMat, accentMat, navyMat, holeMat],
      geometries,
      extra: { knitMat, accentMat, navyMat, holeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, knitMat, accentMat, navyMat, holeMat } = resources;
    const group = new THREE.Group();

    const holedToe = isOdd && diffType === "holed_toe";
    const plainCuff = isOdd && diffType === "plain_cuff";

    const sock = new THREE.Mesh(geometries.sock, knitMat);
    group.add(sock);

    const heel = new THREE.Mesh(geometries.heelPatch, navyMat);
    heel.position.set(-0.11, 0.072, 0.28);
    group.add(heel);

    const toe = new THREE.Mesh(geometries.toePatch, accentMat);
    toe.position.set(0.32, 0.072, 0.27);
    group.add(toe);

    if (holedToe) {
      const hole = new THREE.Mesh(geometries.holePatch, holeMat);
      hole.position.set(0.35, 0.13, 0.27);
      group.add(hole);
    }

    if (!plainCuff) {
      const b1 = new THREE.Mesh(geometries.cuffBand, accentMat);
      b1.position.set(-0.015, 0.072, -0.35);
      group.add(b1);

      const b2 = new THREE.Mesh(geometries.cuffBand, navyMat);
      b2.position.set(-0.015, 0.072, -0.26);
      group.add(b2);
    }

    group.position.x = -0.08;
    return enableShadows(group);
  },
};
