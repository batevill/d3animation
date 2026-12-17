import * as THREE from "three";
import { createBeveledBoxGeometry, createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const BELTS_ITEM = {
  id: "belts",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_prong", "no_keeper"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.14, 1.14],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const leatherMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#6b3f23"),
      roughness: 0.56,
      metalness: 0.04,
      clearcoat: 0.24,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.85,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#deb046"),
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.45,
    });

    const strapRingGeo = createLatheGeometry(
      [
        [0.34, 0.0],
        [0.39, 0.0],
        [0.39, 0.22],
        [0.34, 0.22],
        [0.34, 0.0],
      ],
      56
    );

    const geometries = {
      strap: strapRingGeo,
      buckleSide: createBeveledBoxGeometry(0.036, 0.25, 0.04, 0.01, 0.004),
      buckleBar: createBeveledBoxGeometry(0.24, 0.036, 0.04, 0.01, 0.004),
      prong: new THREE.CylinderGeometry(0.015, 0.015, 0.2, 12),
      keeper: createBeveledBoxGeometry(0.085, 0.245, 0.09, 0.02, 0.006),
    };

    return makeResourceBundle({
      materials: [leatherMat, brassMat],
      geometries,
      extra: { leatherMat, brassMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, leatherMat, brassMat } = resources;
    const group = new THREE.Group();

    const strap = new THREE.Mesh(geometries.strap, leatherMat);
    group.add(strap);

    // Buckle positioned prominently on front-right (+Z) side facing camera
    const buckle = new THREE.Group();
    buckle.position.set(0, 0.11, 0.39);

    for (const bx of [-0.1, 0.1]) {
      const side = new THREE.Mesh(geometries.buckleSide, brassMat);
      side.position.set(bx, -0.12, 0);
      buckle.add(side);
    }
    for (const by of [-0.12, 0.1]) {
      const bar = new THREE.Mesh(geometries.buckleBar, brassMat);
      bar.position.set(0, by, 0);
      buckle.add(bar);
    }

    if (!(isOdd && diffType === "no_prong")) {
      const prong = new THREE.Mesh(geometries.prong, brassMat);
      prong.rotation.z = Math.PI / 2;
      prong.position.set(0, 0.01, 0.012);
      buckle.add(prong);
    }

    group.add(buckle);

    if (!(isOdd && diffType === "no_keeper")) {
      const keeper = new THREE.Mesh(geometries.keeper, leatherMat);
      keeper.position.set(0.22, -0.01, 0.32);
      keeper.rotation.y = 0.56;
      group.add(keeper);
    }

    return enableShadows(group);
  },
};
