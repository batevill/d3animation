import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const SHARPENERS_ITEM = {
  id: "sharpeners",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_hole", "no_blade"],
  cellSpacing: { x: 1.18, z: 1.24 },
  contactShadowScale: [0.96, 1.08],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.94,
  revealTiltX: 0.24,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const alumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd5dc"),
      roughness: 0.28,
      metalness: 0.88,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#eef2f6"),
      roughness: 0.14,
      metalness: 0.96,
      envMapIntensity: 1.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#14171c"),
      roughness: 0.65,
      metalness: 0.15,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.54, 0.38, 0.68, 0.04, 0.02),
      blade: createBeveledBoxGeometry(0.18, 0.024, 0.48, 0.015, 0.004),
      screw: new THREE.CylinderGeometry(0.036, 0.036, 0.022, 18),
      slot: new THREE.BoxGeometry(0.035, 0.03, 0.44),
      hole: new THREE.CylinderGeometry(0.145, 0.095, 0.06, 32),
      holeRim: new THREE.TorusGeometry(0.148, 0.016, 10, 32),
    };

    return makeResourceBundle({
      materials: [alumMat, bladeMat, darkMat],
      geometries,
      extra: { alumMat, bladeMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, alumMat, bladeMat, darkMat } = resources;
    const outer = new THREE.Group();
    const sharp = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, alumMat);
    sharp.add(body);

    if (!(isOdd && diffType === "no_blade")) {
      const slot = new THREE.Mesh(geometries.slot, darkMat);
      slot.position.set(0.02, 0.375, -0.02);
      slot.rotation.y = 0.24;
      sharp.add(slot);

      const blade = new THREE.Mesh(geometries.blade, bladeMat);
      blade.position.set(-0.04, 0.372, -0.02);
      blade.rotation.y = 0.24;
      sharp.add(blade);

      const screw = new THREE.Mesh(geometries.screw, bladeMat);
      screw.position.set(-0.07, 0.398, 0.09);
      sharp.add(screw);
    }

    if (!(isOdd && diffType === "no_hole")) {
      const hole = new THREE.Mesh(geometries.hole, darkMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, 0.19, 0.325);
      sharp.add(hole);

      const rim = new THREE.Mesh(geometries.holeRim, bladeMat);
      rim.position.set(0, 0.19, 0.345);
      sharp.add(rim);
    }

    // Tilt back slightly so both front circular pencil hole and top blade face the overhead camera
    sharp.rotation.x = -0.58;
    sharp.rotation.y = -0.25;
    sharp.position.set(0, 0.16, 0.06);
    outer.add(sharp);
    return enableShadows(outer);
  },
};
