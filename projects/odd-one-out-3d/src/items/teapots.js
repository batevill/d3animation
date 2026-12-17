import * as THREE from "three";
import { createLatheGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const TEAPOTS_ITEM = {
  id: "teapots",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_lid", "no_spout"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.22, 1.04],
  contactShadowRotationY: -0.25,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.36,

  createSharedResources(textures) {
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2b678c"),
      roughness: 0.16,
      metalness: 0.03,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const darkInsideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#221914"),
      roughness: 0.75,
    });

    const bodyGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.24, 0.0],
        [0.34, 0.14],
        [0.36, 0.28],
        [0.3, 0.42],
        [0.21, 0.48],
        [0.21, 0.52],
        [0.18, 0.52],
        [0.18, 0.46],
        [0.0, 0.08],
      ],
      48
    );

    const lidGeo = createLatheGeometry(
      [
        [0.0, 0.5],
        [0.205, 0.5],
        [0.205, 0.53],
        [0.14, 0.58],
        [0.05, 0.59],
        [0.04, 0.63],
        [0.068, 0.67],
        [0.0, 0.69],
      ],
      40
    );

    const handleGeo = createTubeGeometry(
      [
        [-0.28, 0.4, 0],
        [-0.48, 0.41, 0],
        [-0.51, 0.24, 0],
        [-0.44, 0.11, 0],
        [-0.29, 0.1, 0],
      ],
      0.042,
      24,
      12
    );

    const spoutGeo = createTubeGeometry(
      [
        [0.28, 0.16, 0],
        [0.42, 0.24, 0],
        [0.49, 0.42, 0],
        [0.54, 0.48, 0],
      ],
      0.046,
      20,
      12
    );

    const geometries = {
      body: bodyGeo,
      lid: lidGeo,
      handle: handleGeo,
      spout: spoutGeo,
      teaDisc: new THREE.CylinderGeometry(0.175, 0.175, 0.04, 32),
    };

    return makeResourceBundle({
      materials: [ceramicMat, darkInsideMat],
      geometries,
      extra: { ceramicMat, darkInsideMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, ceramicMat, darkInsideMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, ceramicMat);
    group.add(body);

    const handle = new THREE.Mesh(geometries.handle, ceramicMat);
    group.add(handle);

    if (!(isOdd && diffType === "no_spout")) {
      const spout = new THREE.Mesh(geometries.spout, ceramicMat);
      group.add(spout);
    }

    if (isOdd && diffType === "no_lid") {
      const tea = new THREE.Mesh(geometries.teaDisc, darkInsideMat);
      tea.position.y = 0.42;
      group.add(tea);
    } else {
      const lid = new THREE.Mesh(geometries.lid, ceramicMat);
      group.add(lid);
    }

    group.rotation.y = -0.25;
    return enableShadows(group);
  },
};
