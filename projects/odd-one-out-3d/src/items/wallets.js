import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const WALLETS_ITEM = {
  id: "wallets",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_flap", "no_clasp"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.14, 0.96],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.26,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const leatherMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#5c341d"),
      roughness: 0.52,
      metalness: 0.04,
      clearcoat: 0.25,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.85,
    });
    const stitchMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9b982"),
      roughness: 0.6,
    });
    const snapMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e4b343"),
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.45,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.84, 0.15, 0.58, 0.055, 0.018),
      topTrim: createBeveledBoxGeometry(0.76, 0.012, 0.018, 0.005, 0.002),
      claspTab: createBeveledBoxGeometry(0.17, 0.036, 0.26, 0.06, 0.01),
      snapStud: new THREE.CylinderGeometry(0.044, 0.044, 0.025, 24),
      socketStud: new THREE.TorusGeometry(0.038, 0.01, 8, 20),
    };

    return makeResourceBundle({
      materials: [leatherMat, stitchMat, snapMat],
      geometries,
      extra: { leatherMat, stitchMat, snapMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, leatherMat, stitchMat, snapMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, leatherMat);
    group.add(body);

    for (const tz of [-0.23, 0.23]) {
      const trim = new THREE.Mesh(geometries.topTrim, stitchMat);
      trim.position.set(0, 0.148, tz);
      group.add(trim);
    }

    const openFlap = isOdd && diffType === "open_flap";
    const noClasp = isOdd && diffType === "no_clasp";

    if (!noClasp) {
      const socket = new THREE.Mesh(geometries.socketStud, snapMat);
      socket.rotation.x = Math.PI / 2;
      socket.position.set(0, 0.155, 0.14);
      group.add(socket);

      const flapPivot = new THREE.Group();
      flapPivot.position.set(0, 0.155, -0.04);
      if (openFlap) {
        flapPivot.rotation.y = 1.65;
      }

      const tab = new THREE.Mesh(geometries.claspTab, leatherMat);
      tab.position.set(0, 0.002, 0.11);
      flapPivot.add(tab);

      if (!openFlap) {
        const snap = new THREE.Mesh(geometries.snapStud, snapMat);
        snap.position.set(0, 0.035, 0.18);
        flapPivot.add(snap);
      }

      group.add(flapPivot);
    }

    return enableShadows(group);
  },
};
