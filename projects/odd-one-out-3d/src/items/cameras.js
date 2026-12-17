import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const CAMERAS_ITEM = {
  id: "cameras",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_lens", "no_shutter"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.14, 0.96],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f222a"),
      roughness: 0.44,
      metalness: 0.08,
      clearcoat: 0.25,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.95,
    });
    const silverMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde3ea"),
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.45,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#132842"),
      roughness: 0.06,
      metalness: 0.15,
      clearcoat: 1.0,
      envMapIntensity: 1.65,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.84, 0.32, 0.5, 0.055, 0.018),
      topPlate: createBeveledBoxGeometry(0.84, 0.32, 0.13, 0.04, 0.012),
      lensBase: new THREE.CylinderGeometry(0.21, 0.22, 0.18, 36),
      lensRing: new THREE.TorusGeometry(0.195, 0.018, 12, 36),
      lensGlass: new THREE.CylinderGeometry(0.165, 0.165, 0.03, 32),
      mountRing: new THREE.TorusGeometry(0.18, 0.024, 12, 32),
      shutter: new THREE.CylinderGeometry(0.056, 0.056, 0.06, 20),
      viewfinder: createBeveledBoxGeometry(0.16, 0.12, 0.09, 0.025, 0.008),
      sensorMount: new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32),
    };

    return makeResourceBundle({
      materials: [blackMat, silverMat, glassMat],
      geometries,
      extra: { blackMat, silverMat, glassMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, blackMat, silverMat, glassMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, blackMat);
    group.add(body);

    const topPlate = new THREE.Mesh(geometries.topPlate, silverMat);
    topPlate.position.set(0, 0.006, -0.195);
    group.add(topPlate);

    const vf = new THREE.Mesh(geometries.viewfinder, silverMat);
    vf.position.set(0, 0.2, -0.19);
    group.add(vf);

    if (!(isOdd && diffType === "no_shutter")) {
      const shutter = new THREE.Mesh(geometries.shutter, silverMat);
      shutter.rotation.x = Math.PI / 2;
      shutter.position.set(0.26, 0.18, -0.27);
      group.add(shutter);
    }

    if (isOdd && diffType === "no_lens") {
      const mount = new THREE.Mesh(geometries.mountRing, silverMat);
      mount.rotation.x = Math.PI / 2;
      mount.position.set(-0.02, 0.32, 0.05);
      group.add(mount);

      const sensor = new THREE.Mesh(geometries.sensorMount, glassMat);
      sensor.position.set(-0.02, 0.315, 0.05);
      group.add(sensor);
    } else {
      const barrel = new THREE.Mesh(geometries.lensBase, blackMat);
      barrel.position.set(-0.02, 0.39, 0.05);
      group.add(barrel);

      const ring = new THREE.Mesh(geometries.lensRing, silverMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.02, 0.45, 0.05);
      group.add(ring);

      const glass = new THREE.Mesh(geometries.lensGlass, glassMat);
      glass.position.set(-0.02, 0.475, 0.05);
      group.add(glass);
    }

    return enableShadows(group);
  },
};
