import * as THREE from "three";
import { createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const EYEGLASSES_ITEM = {
  id: "eyeglasses",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_lens", "missing_arm"],
  cellSpacing: { x: 1.24, z: 1.24 },
  contactShadowScale: [1.14, 0.94],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.56,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#232026"),
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#a5d8ff"),
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.52,
      clearcoat: 1.0,
      envMapIntensity: 1.6,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e0b248"),
      roughness: 0.22,
      metalness: 0.92,
    });

    const bridgeGeo = createTubeGeometry(
      [
        [-0.06, 0.04, 0.2],
        [0.0, 0.04, 0.17],
        [0.06, 0.04, 0.2],
      ],
      0.018,
      12,
      8
    );

    const armGeo = createTubeGeometry(
      [
        [0.0, 0.04, 0.2],
        [0.02, 0.04, -0.22],
        [-0.04, 0.04, -0.34],
      ],
      0.02,
      16,
      8
    );

    const geometries = {
      rim: new THREE.TorusGeometry(0.18, 0.026, 12, 36),
      lens: new THREE.CylinderGeometry(0.165, 0.165, 0.016, 32),
      bridge: bridgeGeo,
      arm: armGeo,
      hinge: new THREE.BoxGeometry(0.04, 0.032, 0.026),
    };

    return makeResourceBundle({
      materials: [frameMat, lensMat, goldMat],
      geometries,
      extra: { frameMat, lensMat, goldMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, frameMat, lensMat, goldMat } = resources;
    const group = new THREE.Group();

    const missingLens = isOdd && diffType === "missing_lens";
    const missingArm = isOdd && diffType === "missing_arm";

    for (const [idx, rx] of [
      [0, -0.22],
      [1, 0.22],
    ]) {
      const rim = new THREE.Mesh(geometries.rim, frameMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(rx, 0.04, 0.2);
      group.add(rim);

      if (!(missingLens && idx === 1)) {
        const lens = new THREE.Mesh(geometries.lens, lensMat);
        lens.position.set(rx, 0.04, 0.2);
        group.add(lens);
      }
    }

    const bridge = new THREE.Mesh(geometries.bridge, goldMat);
    group.add(bridge);

    const armLeft = new THREE.Mesh(geometries.arm, frameMat);
    armLeft.position.x = -0.39;
    armLeft.rotation.y = 0.12;
    group.add(armLeft);

    const hingeL = new THREE.Mesh(geometries.hinge, goldMat);
    hingeL.position.set(-0.39, 0.04, 0.2);
    group.add(hingeL);

    if (!missingArm) {
      const armRight = new THREE.Mesh(geometries.arm, frameMat);
      armRight.scale.x = -1;
      armRight.position.x = 0.39;
      armRight.rotation.y = -0.12;
      group.add(armRight);

      const hingeR = new THREE.Mesh(geometries.hinge, goldMat);
      hingeR.position.set(0.39, 0.04, 0.2);
      group.add(hingeR);
    }

    return enableShadows(group);
  },
};
