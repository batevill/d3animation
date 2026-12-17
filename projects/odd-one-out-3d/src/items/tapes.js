import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const TAPES_ITEM = {
  id: "tapes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["pulled_end", "no_core"],
  cellSpacing: { x: 1.24, z: 1.24 },
  contactShadowScale: [1.14, 1.14],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.36,

  createSharedResources(textures) {
    const tapeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e8b948"),
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f0ece3"),
      roughness: 0.68,
      metalness: 0.02,
    });
    const coreStripeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.55,
      metalness: 0.02,
    });
    const tailMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f5d782"),
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });

    const rollGeo = createLatheGeometry(
      [
        [0.24, 0.0],
        [0.44, 0.0],
        [0.44, 0.24],
        [0.24, 0.24],
        [0.24, 0.0],
      ],
      64
    );
    const coreGeo = createLatheGeometry(
      [
        [0.2, 0.0],
        [0.242, 0.0],
        [0.242, 0.242],
        [0.2, 0.242],
        [0.2, 0.0],
      ],
      56
    );
    const darkHoleGeo = createLatheGeometry(
      [
        [0.23, 0.0],
        [0.242, 0.0],
        [0.242, 0.242],
        [0.23, 0.242],
        [0.23, 0.0],
      ],
      48
    );

    const geometries = {
      roll: rollGeo,
      core: coreGeo,
      darkHole: darkHoleGeo,
      innerRing: new THREE.TorusGeometry(0.22, 0.014, 10, 48),
      tail: new THREE.BoxGeometry(0.32, 0.22, 0.014),
    };

    return makeResourceBundle({
      materials: [tapeMat, coreMat, coreStripeMat, tailMat],
      geometries,
      extra: { tapeMat, coreMat, coreStripeMat, tailMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, tapeMat, coreMat, coreStripeMat, tailMat } = resources;
    const group = new THREE.Group();

    const roll = new THREE.Mesh(geometries.roll, tapeMat);
    group.add(roll);

    const noCore = isOdd && diffType === "no_core";
    if (!noCore) {
      const core = new THREE.Mesh(geometries.core, coreMat);
      group.add(core);

      const stripe = new THREE.Mesh(geometries.innerRing, coreStripeMat);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.242;
      group.add(stripe);
    }

    if (isOdd && diffType === "pulled_end") {
      const tail = new THREE.Mesh(geometries.tail, tailMat);
      tail.position.set(0.39, 0.12, 0.28);
      tail.rotation.y = -0.78;
      group.add(tail);
    }

    return enableShadows(group);
  },
};
