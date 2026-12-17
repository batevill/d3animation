import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const SALT_SHAKERS_ITEM = {
  id: "salt_shakers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_holes", "half_empty"],
  cellSpacing: { x: 1.18, z: 1.2 },
  contactShadowScale: [0.88, 0.88],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.6,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e8f4f8"),
      roughness: 0.08,
      metalness: 0.02,
      transparent: true,
      opacity: 0.48,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    });
    const saltMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f7f6f2"),
      roughness: 0.88,
      metalness: 0.0,
      roughnessMap: textures.microRoughness,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e2e7ed"),
      roughness: 0.16,
      metalness: 0.95,
      envMapIntensity: 1.5,
    });
    const holeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#16191f"),
      roughness: 0.8,
    });

    const capGeo = createLatheGeometry(
      [
        [0.24, 0.42],
        [0.245, 0.49],
        [0.21, 0.56],
        [0.12, 0.595],
        [0.0, 0.605],
      ],
      40
    );

    const geometries = {
      glassBody: new THREE.CylinderGeometry(0.24, 0.26, 0.44, 12),
      saltFull: new THREE.CylinderGeometry(0.21, 0.225, 0.36, 24),
      saltHalf: new THREE.CylinderGeometry(0.218, 0.225, 0.14, 24),
      cap: capGeo,
      capCollar: new THREE.TorusGeometry(0.242, 0.015, 10, 36),
      holeDot: new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12),
    };

    return makeResourceBundle({
      materials: [glassMat, saltMat, steelMat, holeMat],
      geometries,
      extra: { glassMat, saltMat, steelMat, holeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, glassMat, saltMat, steelMat, holeMat } = resources;
    const group = new THREE.Group();

    const halfEmpty = isOdd && diffType === "half_empty";
    const noHoles = isOdd && diffType === "no_holes";

    const salt = new THREE.Mesh(halfEmpty ? geometries.saltHalf : geometries.saltFull, saltMat);
    salt.position.y = halfEmpty ? 0.095 : 0.205;
    group.add(salt);

    const glass = new THREE.Mesh(geometries.glassBody, glassMat);
    glass.position.y = 0.22;
    group.add(glass);

    const cap = new THREE.Mesh(geometries.cap, steelMat);
    group.add(cap);

    const collar = new THREE.Mesh(geometries.capCollar, steelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.43;
    group.add(collar);

    if (!noHoles) {
      const holeCoords = [[0, 0, 0.602]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        holeCoords.push([Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.592]);
      }
      for (const [hx, hz, hy] of holeCoords) {
        const dot = new THREE.Mesh(geometries.holeDot, holeMat);
        dot.position.set(hx, hy, hz);
        group.add(dot);
      }
    }

    return enableShadows(group);
  },
};
