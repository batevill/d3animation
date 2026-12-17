import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildForkBodyGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.052, 0.64);
  s.quadraticCurveTo(0, 0.695, 0.052, 0.64);
  s.quadraticCurveTo(0.052, 0.38, 0.032, 0.14);
  s.lineTo(0.034, -0.06);
  s.quadraticCurveTo(0.145, -0.11, 0.148, -0.2);
  s.lineTo(-0.148, -0.2);
  s.quadraticCurveTo(-0.145, -0.11, -0.034, -0.06);
  s.lineTo(-0.032, 0.14);
  s.quadraticCurveTo(-0.052, 0.38, -0.052, 0.64);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
}

export const FORKS_ITEM = {
  id: "forks",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["three_tines", "bent_tine"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.5, 1.66],
  contactShadowRotationY: 0.5,
  contactShadowOpacity: 0.52,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e4e9f0"),
      roughness: 0.16,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const tineShape = new THREE.Shape();
    tineShape.moveTo(-0.017, 0);
    tineShape.lineTo(-0.008, 0.34);
    tineShape.lineTo(0.008, 0.34);
    tineShape.lineTo(0.017, 0);
    tineShape.closePath();

    const geometries = {
      body: buildForkBodyGeo(),
      tine: createFlatExtrudeGeometry(tineShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.004,
        bevelSegments: 1,
      }),
    };

    return makeResourceBundle({
      materials: [steelMat],
      geometries,
      extra: { steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, steelMat);
    group.add(body);

    const xs = [-0.115, -0.038, 0.038, 0.115];
    const threeTines = isOdd && diffType === "three_tines";
    const bentTine = isOdd && diffType === "bent_tine";

    xs.forEach((tx, idx) => {
      if (threeTines && idx === 2) return;
      const tine = new THREE.Mesh(geometries.tine, steelMat);
      tine.position.set(tx, 0.004, 0.18);
      if (bentTine && idx === 3) {
        tine.rotation.y = 0.42;
      }
      group.add(tine);
    });

    group.rotation.y = -0.5;
    group.position.z = 0.08;
    return enableShadows(group);
  },
};
