import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const BOWLING_PINS_ITEM = {
  id: "bowling_pins",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_stripes", "one_stripe"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.56, 1.66],
  contactShadowRotationY: 0.5,
  contactShadowOpacity: 0.58,
  revealLift: 1.06,
  revealTiltX: 0.16,
  revealSpin: 0.25,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f6f2e9"),
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.94,
      clearcoatRoughness: 0.06,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const stripeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d9232e"),
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.85,
    });

    const pinGeo = createLatheGeometry(
      [
        [0.0, -0.58],
        [0.11, -0.58],
        [0.165, -0.35],
        [0.2, -0.14],
        [0.175, 0.06],
        [0.095, 0.26],
        [0.088, 0.36],
        [0.112, 0.48],
        [0.095, 0.56],
        [0.04, 0.595],
        [0.0, 0.6],
      ],
      48
    );

    const geometries = {
      pin: pinGeo,
      stripeLower: new THREE.CylinderGeometry(0.104, 0.122, 0.042, 36),
      stripeUpper: new THREE.CylinderGeometry(0.094, 0.102, 0.042, 36),
    };

    return makeResourceBundle({
      materials: [bodyMat, stripeMat],
      geometries,
      extra: { bodyMat, stripeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, stripeMat } = resources;
    const outer = new THREE.Group();
    const pin = new THREE.Group();

    const noStripes = isOdd && diffType === "no_stripes";
    const oneStripe = isOdd && diffType === "one_stripe";

    const body = new THREE.Mesh(geometries.pin, bodyMat);
    pin.add(body);

    if (!noStripes) {
      const s1 = new THREE.Mesh(geometries.stripeLower, stripeMat);
      s1.position.y = 0.22;
      pin.add(s1);

      if (!oneStripe) {
        const s2 = new THREE.Mesh(geometries.stripeUpper, stripeMat);
        s2.position.y = 0.285;
        pin.add(s2);
      }
    }

    pin.rotation.x = Math.PI / 2 - 0.1;
    pin.rotation.z = -0.5;
    pin.position.y = 0.2;
    outer.add(pin);
    return enableShadows(outer);
  },
};
