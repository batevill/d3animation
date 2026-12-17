import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const COMBS_ITEM = {
  id: "combs",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_teeth", "no_handle_gap"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.56, 1.56],
  contactShadowRotationY: 0.48,
  contactShadowOpacity: 0.54,
  revealLift: 0.96,
  revealTiltX: 0.22,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const tortoiseMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#b45309"),
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });

    const geometries = {
      spine: createBeveledBoxGeometry(0.085, 0.045, 1.04, 0.035, 0.012),
      fineTooth: createBeveledBoxGeometry(0.24, 0.026, 0.024, 0.01, 0.004),
      wideTooth: createBeveledBoxGeometry(0.24, 0.026, 0.038, 0.012, 0.004),
    };

    return makeResourceBundle({
      materials: [tortoiseMat],
      geometries,
      extra: { tortoiseMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, tortoiseMat } = resources;
    const group = new THREE.Group();

    const spine = new THREE.Mesh(geometries.spine, tortoiseMat);
    spine.position.set(-0.11, 0, 0);
    group.add(spine);

    const missingTeeth = isOdd && diffType === "missing_teeth";
    const uniformTeeth = isOdd && diffType === "no_handle_gap";

    if (uniformTeeth) {
      for (let i = 0; i < 16; i++) {
        const z = -0.45 + i * 0.06;
        const tooth = new THREE.Mesh(geometries.fineTooth, tortoiseMat);
        tooth.position.set(0.02, 0.008, z);
        group.add(tooth);
      }
    } else {
      // Half wide teeth (top), half fine teeth (bottom)
      for (let i = 0; i < 5; i++) {
        const z = -0.44 + i * 0.095;
        const tooth = new THREE.Mesh(geometries.wideTooth, tortoiseMat);
        tooth.position.set(0.02, 0.008, z);
        group.add(tooth);
      }
      for (let i = 0; i < 9; i++) {
        if (missingTeeth && (i === 3 || i === 4)) continue;
        const z = 0.04 + i * 0.052;
        const tooth = new THREE.Mesh(geometries.fineTooth, tortoiseMat);
        tooth.position.set(0.02, 0.008, z);
        group.add(tooth);
      }
    }

    group.rotation.y = -0.48;
    return enableShadows(group);
  },
};
