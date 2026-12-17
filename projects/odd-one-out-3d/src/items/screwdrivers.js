import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const SCREWDRIVERS_ITEM = {
  id: "screwdrivers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["flat_handle", "broken_tip"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.44, 1.76],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.54,
  revealLift: 1.06,
  revealTiltX: 0.16,
  revealSpin: 0.24,

  createSharedResources(textures) {
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d93829"),
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f242d"),
      roughness: 0.48,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e3e8ee"),
      roughness: 0.14,
      metalness: 0.96,
      envMapIntensity: 1.5,
    });

    const geometries = {
      handleCore: new THREE.CylinderGeometry(0.115, 0.105, 0.54, 28),
      handleEnd: new THREE.SphereGeometry(0.11, 24, 14),
      flute: new THREE.CapsuleGeometry(0.024, 0.36, 4, 8),
      bolster: new THREE.CylinderGeometry(0.078, 0.105, 0.1, 24),
      shaft: new THREE.CylinderGeometry(0.032, 0.032, 0.68, 20),
      brokenShaft: new THREE.CylinderGeometry(0.032, 0.032, 0.42, 20),
      tip: new THREE.BoxGeometry(0.072, 0.12, 0.022),
    };

    return makeResourceBundle({
      materials: [handleMat, collarMat, chromeMat],
      geometries,
      extra: { handleMat, collarMat, chromeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, handleMat, collarMat, chromeMat } = resources;
    const outer = new THREE.Group();
    const driver = new THREE.Group();

    const flatHandle = isOdd && diffType === "flat_handle";
    const brokenTip = isOdd && diffType === "broken_tip";

    const core = new THREE.Mesh(geometries.handleCore, handleMat);
    core.position.y = 0.28;
    driver.add(core);

    const end = new THREE.Mesh(geometries.handleEnd, handleMat);
    end.position.y = 0.55;
    driver.add(end);

    if (!flatHandle) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const flute = new THREE.Mesh(geometries.flute, collarMat);
        flute.position.set(Math.cos(a) * 0.11, 0.28, Math.sin(a) * 0.11);
        driver.add(flute);
      }
    }

    const bolster = new THREE.Mesh(geometries.bolster, collarMat);
    bolster.position.y = -0.02;
    driver.add(bolster);

    const shaft = new THREE.Mesh(brokenTip ? geometries.brokenShaft : geometries.shaft, chromeMat);
    shaft.position.y = brokenTip ? -0.26 : -0.38;
    driver.add(shaft);

    if (!brokenTip) {
      const tip = new THREE.Mesh(geometries.tip, chromeMat);
      tip.position.y = -0.76;
      driver.add(tip);
    }

    driver.rotation.x = Math.PI / 2;
    driver.rotation.z = -0.54;
    driver.position.y = 0.12;
    outer.add(driver);
    return enableShadows(outer);
  },
};
