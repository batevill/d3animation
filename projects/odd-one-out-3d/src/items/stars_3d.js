import * as THREE from "three";
import { createFlatExtrudeGeometry, createStarShape, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const STARS_3D_ITEM = {
  id: "stars_3d",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["four_points", "six_points"],
  cellSpacing: { x: 1.06, z: 1.06 },
  contactShadowScale: [1.0, 1.0],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.4,

  createSharedResources(textures) {
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f5b82e"),
      roughness: 0.14,
      metalness: 0.85,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.55,
    });

    const opts = {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.025,
      bevelSegments: 2,
    };

    const geometries = {
      star5: createFlatExtrudeGeometry(createStarShape(5, 0.43, 0.2), opts),
      star4: createFlatExtrudeGeometry(createStarShape(4, 0.43, 0.19), opts),
      star6: createFlatExtrudeGeometry(createStarShape(6, 0.43, 0.22), opts),
    };

    return makeResourceBundle({
      materials: [goldMat],
      geometries,
      extra: { goldMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, goldMat } = resources;
    const group = new THREE.Group();

    let geo = geometries.star5;
    if (isOdd && diffType === "four_points") geo = geometries.star4;
    else if (isOdd && diffType === "six_points") geo = geometries.star6;

    const star = new THREE.Mesh(geo, goldMat);
    group.add(star);

    return enableShadows(group);
  },
};
