import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const BOLTS_ITEM = {
  id: "bolts",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["smooth_shaft", "round_head"],
  cellSpacing: { x: 1.22, z: 1.28 },
  contactShadowScale: [0.58, 1.48],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.58,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce2ea"),
      roughness: 0.2,
      metalness: 0.95,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const geometries = {
      hexHead: new THREE.CylinderGeometry(0.22, 0.22, 0.16, 6),
      roundHead: new THREE.CylinderGeometry(0.21, 0.21, 0.16, 32),
      washer: new THREE.CylinderGeometry(0.24, 0.24, 0.025, 32),
      shank: new THREE.CylinderGeometry(0.11, 0.11, 0.78, 28),
      chamfer: new THREE.CylinderGeometry(0.11, 0.085, 0.04, 24),
      threadRing: new THREE.TorusGeometry(0.112, 0.017, 10, 28),
    };

    return makeResourceBundle({
      materials: [steelMat],
      geometries,
      extra: { steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat } = resources;
    const outer = new THREE.Group();
    const bolt = new THREE.Group();

    const smooth = isOdd && diffType === "smooth_shaft";
    const roundHead = isOdd && diffType === "round_head";

    const head = new THREE.Mesh(roundHead ? geometries.roundHead : geometries.hexHead, steelMat);
    head.position.y = 0.44;
    bolt.add(head);

    const washer = new THREE.Mesh(geometries.washer, steelMat);
    washer.position.y = 0.35;
    bolt.add(washer);

    const shank = new THREE.Mesh(geometries.shank, steelMat);
    shank.position.y = -0.04;
    bolt.add(shank);

    const chamfer = new THREE.Mesh(geometries.chamfer, steelMat);
    chamfer.position.y = -0.45;
    bolt.add(chamfer);

    if (!smooth) {
      for (let i = 0; i < 9; i++) {
        const ring = new THREE.Mesh(geometries.threadRing, steelMat);
        ring.rotation.x = Math.PI / 2 + 0.07;
        ring.position.y = -0.38 + i * 0.068;
        bolt.add(ring);
      }
    }

    bolt.rotation.x = Math.PI / 2;
    bolt.rotation.z = -0.54;
    bolt.position.y = 0.22;
    outer.add(bolt);
    return enableShadows(outer);
  },
};
