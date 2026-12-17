import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const REMOTES_ITEM = {
  id: "remotes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_center_btn", "no_power_btn"],
  cellSpacing: { x: 1.2, z: 1.34 },
  contactShadowScale: [0.64, 1.5],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f232c"),
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.48,
      clearcoatRoughness: 0.16,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.1,
    });
    const btnMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#8891a0"),
      roughness: 0.42,
      metalness: 0.15,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ced5df"),
      roughness: 0.28,
      metalness: 0.55,
    });
    const powerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dc2626"),
      roughness: 0.3,
      metalness: 0.08,
    });
    const accentBtnMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f59e0b"),
      roughness: 0.28,
      metalness: 0.12,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.36, 0.095, 0.98, 0.06, 0.018),
      powerBtn: new THREE.CylinderGeometry(0.036, 0.036, 0.025, 20),
      dpadRing: new THREE.TorusGeometry(0.098, 0.024, 10, 32),
      okBtn: new THREE.CylinderGeometry(0.056, 0.056, 0.03, 24),
      smallBtn: createBeveledBoxGeometry(0.072, 0.022, 0.045, 0.012, 0.004),
      rockerBtn: createBeveledBoxGeometry(0.07, 0.022, 0.13, 0.018, 0.005),
    };

    return makeResourceBundle({
      materials: [bodyMat, btnMat, ringMat, powerMat, accentBtnMat],
      geometries,
      extra: { bodyMat, btnMat, ringMat, powerMat, accentBtnMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, btnMat, ringMat, powerMat, accentBtnMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, bodyMat);
    group.add(body);

    if (!(isOdd && diffType === "no_power_btn")) {
      const power = new THREE.Mesh(geometries.powerBtn, powerMat);
      power.position.set(-0.09, 0.1, -0.39);
      group.add(power);
    }

    const mute = new THREE.Mesh(geometries.powerBtn, btnMat);
    mute.position.set(0.09, 0.1, -0.39);
    group.add(mute);

    const dpad = new THREE.Mesh(geometries.dpadRing, ringMat);
    dpad.rotation.x = Math.PI / 2;
    dpad.position.set(0, 0.1, -0.18);
    group.add(dpad);

    if (!(isOdd && diffType === "no_center_btn")) {
      const ok = new THREE.Mesh(geometries.okBtn, accentBtnMat);
      ok.position.set(0, 0.104, -0.18);
      group.add(ok);
    }

    for (const rx of [-0.095, 0.095]) {
      const rocker = new THREE.Mesh(geometries.rockerBtn, btnMat);
      rocker.position.set(rx, 0.088, 0.02);
      group.add(rocker);
    }

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const b = new THREE.Mesh(geometries.smallBtn, btnMat);
        b.position.set((c - 1) * 0.095, 0.088, 0.19 + r * 0.085);
        group.add(b);
      }
    }

    return enableShadows(group);
  },
};
