import * as THREE from "three";
import { createLatheGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const UMBRELLAS_ITEM = {
  id: "umbrellas",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["closed", "straight_handle"],
  cellSpacing: { x: 1.24, z: 1.28 },
  contactShadowScale: [1.08, 1.22],
  contactShadowRotationY: 0.4,
  contactShadowOpacity: 0.58,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.44,
      metalness: 0.03,
      clearcoat: 0.2,
      roughnessMap: textures.microRoughness,
      side: THREE.DoubleSide,
    });
    const woodMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#7c4a24"),
      roughness: 0.32,
      metalness: 0.03,
      clearcoat: 0.72,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde3ea"),
      roughness: 0.18,
      metalness: 0.94,
    });

    const openDomeGeo = createLatheGeometry(
      [
        [0.44, 0.22],
        [0.37, 0.35],
        [0.22, 0.46],
        [0.04, 0.52],
        [0.0, 0.525],
      ],
      8
    );

    const closedConeGeo = createLatheGeometry(
      [
        [0.0, -0.15],
        [0.068, -0.12],
        [0.078, 0.12],
        [0.055, 0.45],
        [0.018, 0.62],
        [0.0, 0.63],
      ],
      24
    );

    const hookHandleGeo = createTubeGeometry(
      [
        [0.0, -0.12, 0],
        [0.0, -0.34, 0],
        [0.04, -0.44, 0],
        [0.12, -0.45, 0],
        [0.18, -0.38, 0],
      ],
      0.036,
      20,
      10
    );

    const geometries = {
      openDome: openDomeGeo,
      closedCone: closedConeGeo,
      closedStrap: new THREE.CylinderGeometry(0.082, 0.082, 0.045, 24),
      shaft: new THREE.CylinderGeometry(0.018, 0.018, 0.84, 14),
      finial: new THREE.CylinderGeometry(0.014, 0.022, 0.14, 12),
      hookHandle: hookHandleGeo,
      straightHandle: new THREE.CapsuleGeometry(0.036, 0.26, 6, 12),
    };

    return makeResourceBundle({
      materials: [canopyMat, woodMat, steelMat],
      geometries,
      extra: { canopyMat, woodMat, steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, canopyMat, woodMat, steelMat } = resources;
    const outer = new THREE.Group();
    const umb = new THREE.Group();

    const isClosed = isOdd && diffType === "closed";
    const straightHandle = isOdd && diffType === "straight_handle";

    const shaft = new THREE.Mesh(geometries.shaft, steelMat);
    shaft.position.y = 0.22;
    umb.add(shaft);

    const finial = new THREE.Mesh(geometries.finial, steelMat);
    finial.position.y = 0.58;
    umb.add(finial);

    if (isClosed) {
      const closed = new THREE.Mesh(geometries.closedCone, canopyMat);
      umb.add(closed);

      const strap = new THREE.Mesh(geometries.closedStrap, woodMat);
      strap.position.y = 0.08;
      umb.add(strap);
    } else {
      const dome = new THREE.Mesh(geometries.openDome, canopyMat);
      umb.add(dome);
    }

    if (straightHandle) {
      const sh = new THREE.Mesh(geometries.straightHandle, woodMat);
      sh.position.y = -0.28;
      umb.add(sh);
    } else {
      const hh = new THREE.Mesh(geometries.hookHandle, woodMat);
      umb.add(hh);
    }

    // Tilt back/angled so both canopy (open vs closed) and curved wooden J-hook handle sit cleanly above table
    umb.rotation.x = Math.PI * 0.34;
    umb.rotation.z = -0.45;
    umb.position.set(0, 0.32, 0.04);
    outer.add(umb);
    return enableShadows(outer);
  },
};
