import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const PUSHPINS_ITEM = {
  id: "pushpins",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_needle", "flat_head"],
  cellSpacing: { x: 1.18, z: 1.24 },
  contactShadowScale: [0.72, 1.3],
  contactShadowRotationY: -0.45,
  contactShadowOpacity: 0.56,
  revealLift: 0.96,
  revealTiltX: 0.22,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const plasticMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d92b3a"),
      roughness: 0.2,
      metalness: 0.03,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8edf3"),
      roughness: 0.14,
      metalness: 0.96,
      envMapIntensity: 1.5,
    });

    const hourglassGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.24, 0.0],
        [0.24, 0.06],
        [0.14, 0.13],
        [0.125, 0.26],
        [0.2, 0.36],
        [0.2, 0.42],
        [0.15, 0.44],
        [0.0, 0.445],
      ],
      40
    );

    const flatCapGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.24, 0.0],
        [0.24, 0.09],
        [0.21, 0.11],
        [0.0, 0.115],
      ],
      40
    );

    const geometries = {
      hourglass: hourglassGeo,
      flatCap: flatCapGeo,
      needle: new THREE.CylinderGeometry(0.022, 0.004, 0.46, 16),
    };

    return makeResourceBundle({
      materials: [plasticMat, steelMat],
      geometries,
      extra: { plasticMat, steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, plasticMat, steelMat } = resources;
    const outer = new THREE.Group();
    const pin = new THREE.Group();

    const flatHead = isOdd && diffType === "flat_head";
    const head = new THREE.Mesh(flatHead ? geometries.flatCap : geometries.hourglass, plasticMat);
    head.rotation.x = Math.PI;
    head.position.y = flatHead ? 0.115 : 0.445;
    pin.add(head);

    if (!(isOdd && diffType === "no_needle")) {
      const needle = new THREE.Mesh(geometries.needle, steelMat);
      needle.position.y = -0.22;
      pin.add(needle);
    }

    // Rest tilted forward sideways so both sculpted head and steel pin point are clearly seen
    pin.rotation.x = Math.PI * 0.38;
    pin.rotation.z = -0.45;
    pin.position.set(0, 0.21, -0.04);
    outer.add(pin);
    return enableShadows(outer);
  },
};
