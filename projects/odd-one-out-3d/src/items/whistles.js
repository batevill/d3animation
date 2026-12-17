import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const WHISTLES_ITEM = {
  id: "whistles",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_hole", "no_ring"],
  cellSpacing: { x: 1.2, z: 1.24 },
  contactShadowScale: [1.06, 0.88],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e3e8ef"),
      roughness: 0.14,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.55,
    });
    const holeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#14171d"),
      roughness: 0.85,
    });

    const geometries = {
      chamber: new THREE.CylinderGeometry(0.24, 0.24, 0.26, 36),
      mouthpiece: createBeveledBoxGeometry(0.36, 0.25, 0.2, 0.04, 0.015),
      blowHole: new THREE.BoxGeometry(0.14, 0.04, 0.13),
      ringBoss: new THREE.CylinderGeometry(0.052, 0.052, 0.08, 16),
      ring: new THREE.TorusGeometry(0.095, 0.02, 10, 28),
      pea: new THREE.SphereGeometry(0.055, 16, 12),
    };

    return makeResourceBundle({
      materials: [chromeMat, holeMat],
      geometries,
      extra: { chromeMat, holeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, chromeMat, holeMat } = resources;
    const outer = new THREE.Group();
    const whistle = new THREE.Group();

    const noHole = isOdd && diffType === "no_hole";
    const noRing = isOdd && diffType === "no_ring";

    const chamber = new THREE.Mesh(geometries.chamber, chromeMat);
    chamber.rotation.z = Math.PI / 2;
    chamber.position.set(-0.08, 0.24, 0);
    whistle.add(chamber);

    const mouth = new THREE.Mesh(geometries.mouthpiece, chromeMat);
    mouth.position.set(0.18, 0.22, -0.14);
    whistle.add(mouth);

    if (!noHole) {
      const hole = new THREE.Mesh(geometries.blowHole, holeMat);
      hole.position.set(0.12, 0.46, -0.14);
      whistle.add(hole);
    }

    if (!noRing) {
      const boss = new THREE.Mesh(geometries.ringBoss, chromeMat);
      boss.rotation.z = Math.PI / 2;
      boss.position.set(-0.32, 0.24, 0);
      whistle.add(boss);

      const ring = new THREE.Mesh(geometries.ring, chromeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.42, 0.24, 0);
      whistle.add(ring);
    }

    // Rotate diagonally so top blow hole + chamber + ring are all super clean from camera
    whistle.rotation.y = 0.45;
    whistle.rotation.x = 0.15;
    outer.add(whistle);
    return enableShadows(outer);
  },
};
