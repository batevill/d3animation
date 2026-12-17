import * as THREE from "three";
import { createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const PAINT_ROLLERS_ITEM = {
  id: "paint_rollers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["flipped_handle", "no_roller"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.95, 1.48],
  contactShadowRotationY: 0.4,
  contactShadowOpacity: 0.56,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const rollerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#facc15"),
      roughness: 0.88,
      metalness: 0.01,
      roughnessMap: textures.microRoughness,
    });
    const wireMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce3eb"),
      roughness: 0.18,
      metalness: 0.94,
      envMapIntensity: 1.45,
    });
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dc2626"),
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.72,
    });

    const wireGeo = createTubeGeometry(
      [
        [-0.25, 0.14, -0.26],
        [0.29, 0.14, -0.26],
        [0.34, 0.14, -0.2],
        [0.26, 0.14, -0.06],
        [0.0, 0.14, 0.02],
        [0.0, 0.14, 0.2],
      ],
      0.022,
      36,
      10
    );

    const geometries = {
      wire: wireGeo,
      roller: new THREE.CylinderGeometry(0.14, 0.14, 0.54, 32),
      endCap: new THREE.CylinderGeometry(0.12, 0.12, 0.555, 24),
      handle: new THREE.CapsuleGeometry(0.058, 0.34, 6, 14),
    };

    return makeResourceBundle({
      materials: [rollerMat, wireMat, handleMat],
      geometries,
      extra: { rollerMat, wireMat, handleMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, rollerMat, wireMat, handleMat } = resources;
    const group = new THREE.Group();

    const flipped = isOdd && diffType === "flipped_handle";
    const noRoller = isOdd && diffType === "no_roller";

    const head = new THREE.Group();
    if (flipped) head.rotation.y = Math.PI;

    const wire = new THREE.Mesh(geometries.wire, wireMat);
    head.add(wire);

    if (!noRoller) {
      const cap = new THREE.Mesh(geometries.endCap, handleMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0.02, 0.14, -0.26);
      head.add(cap);

      const roller = new THREE.Mesh(geometries.roller, rollerMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0.02, 0.14, -0.26);
      head.add(roller);
    }

    const handle = new THREE.Mesh(geometries.handle, handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.14, 0.38);
    head.add(handle);

    group.add(head);
    group.rotation.y = -0.35;
    return enableShadows(group);
  },
};
