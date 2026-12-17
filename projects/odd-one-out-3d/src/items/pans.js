import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const PANS_ITEM = {
  id: "pans",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_handle", "no_rim"],
  cellSpacing: { x: 1.24, z: 1.34 },
  contactShadowScale: [1.05, 1.56],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const panMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#262930"),
      roughness: 0.36,
      metalness: 0.45,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.1,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e1e6ec"),
      roughness: 0.18,
      metalness: 0.94,
      envMapIntensity: 1.45,
    });
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c0292f"),
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.65,
    });

    const bowlGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.29, 0.0],
        [0.36, 0.09],
        [0.37, 0.17],
        [0.34, 0.17],
        [0.28, 0.04],
        [0.0, 0.04],
      ],
      48
    );

    const geometries = {
      bowl: bowlGeo,
      rim: new THREE.TorusGeometry(0.355, 0.015, 10, 48),
      neck: new THREE.BoxGeometry(0.065, 0.045, 0.14),
      handle: new THREE.CapsuleGeometry(0.046, 0.42, 6, 14),
    };

    return makeResourceBundle({
      materials: [panMat, steelMat, handleMat],
      geometries,
      extra: { panMat, steelMat, handleMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, panMat, steelMat, handleMat } = resources;
    const group = new THREE.Group();

    const bowl = new THREE.Mesh(geometries.bowl, panMat);
    bowl.position.z = -0.16;
    group.add(bowl);

    if (!(isOdd && diffType === "no_rim")) {
      const rim = new THREE.Mesh(geometries.rim, steelMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.17, -0.16);
      group.add(rim);
    }

    if (!(isOdd && diffType === "no_handle")) {
      const neck = new THREE.Mesh(geometries.neck, steelMat);
      neck.position.set(0, 0.14, 0.24);
      group.add(neck);

      const handle = new THREE.Mesh(geometries.handle, handleMat);
      handle.rotation.x = Math.PI / 2 - 0.12;
      handle.position.set(0, 0.165, 0.48);
      group.add(handle);
    }

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
