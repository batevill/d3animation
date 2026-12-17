import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildClawGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.055);
  s.quadraticCurveTo(-0.14, -0.04, -0.24, -0.11);
  s.lineTo(-0.22, -0.04);
  s.quadraticCurveTo(-0.12, 0.04, 0, 0.055);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
  });
}

export const HAMMERS_ITEM = {
  id: "hammers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_claw", "short_handle"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.85, 1.7],
  contactShadowRotationY: 0.5,
  contactShadowOpacity: 0.58,
  revealLift: 1.06,
  revealTiltX: 0.18,
  revealSpin: 0.25,

  createSharedResources(textures) {
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c9945a"),
      roughness: 0.56,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.75,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#adb5bf"),
      roughness: 0.24,
      metalness: 0.92,
      envMapIntensity: 1.45,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f242c"),
      roughness: 0.72,
    });

    const geometries = {
      handleLong: new THREE.CapsuleGeometry(0.068, 0.9, 6, 16),
      handleShort: new THREE.CapsuleGeometry(0.068, 0.42, 6, 16),
      grip: new THREE.CapsuleGeometry(0.075, 0.38, 6, 16),
      headCore: new THREE.BoxGeometry(0.2, 0.16, 0.18),
      neck: new THREE.CylinderGeometry(0.062, 0.075, 0.12, 20),
      face: new THREE.CylinderGeometry(0.09, 0.082, 0.1, 24),
      claw: buildClawGeo(),
    };

    return makeResourceBundle({
      materials: [woodMat, steelMat, gripMat],
      geometries,
      extra: { woodMat, steelMat, gripMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, woodMat, steelMat, gripMat } = resources;
    const outer = new THREE.Group();
    const hammer = new THREE.Group();

    const noClaw = isOdd && diffType === "no_claw";
    const shortHandle = isOdd && diffType === "short_handle";

    const handle = new THREE.Mesh(shortHandle ? geometries.handleShort : geometries.handleLong, woodMat);
    handle.position.y = shortHandle ? 0.14 : -0.1;
    hammer.add(handle);

    if (!shortHandle) {
      const grip = new THREE.Mesh(geometries.grip, gripMat);
      grip.position.y = -0.36;
      hammer.add(grip);
    }

    const headCore = new THREE.Mesh(geometries.headCore, steelMat);
    headCore.position.set(0, 0.42, 0);
    hammer.add(headCore);

    const neck = new THREE.Mesh(geometries.neck, steelMat);
    neck.rotation.z = -Math.PI / 2;
    neck.position.set(0.14, 0.42, 0);
    hammer.add(neck);

    const face = new THREE.Mesh(geometries.face, steelMat);
    face.rotation.z = -Math.PI / 2;
    face.position.set(0.23, 0.42, 0);
    hammer.add(face);

    if (!noClaw) {
      for (const cz of [-0.045, 0.045]) {
        const claw = new THREE.Mesh(geometries.claw, steelMat);
        claw.scale.z = 0.42;
        claw.rotation.x = Math.PI / 2;
        claw.position.set(-0.08, 0.42, cz);
        hammer.add(claw);
      }
    }

    hammer.rotation.x = Math.PI / 2;
    hammer.rotation.z = -0.5;
    hammer.position.set(0, 0.095, -0.06);
    outer.add(hammer);
    return enableShadows(outer);
  },
};
