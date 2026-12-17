import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const SPEAKERS_ITEM = {
  id: "speakers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["one_driver", "no_dustcap"],
  cellSpacing: { x: 1.2, z: 1.28 },
  contactShadowScale: [0.92, 1.28],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.94,
  revealTiltX: 0.25,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#6b442a"),
      roughness: 0.55,
      metalness: 0.04,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.8,
    });
    const baffleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1c1f26"),
      roughness: 0.48,
      metalness: 0.12,
    });
    const coneMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2a2f3a"),
      roughness: 0.38,
      metalness: 0.25,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d98b38"),
      roughness: 0.28,
      metalness: 0.78,
      envMapIntensity: 1.35,
    });

    const geometries = {
      cabinet: createBeveledBoxGeometry(0.56, 0.32, 0.88, 0.05, 0.018),
      baffle: createBeveledBoxGeometry(0.48, 0.025, 0.8, 0.03, 0.008),
      wooferRing: new THREE.TorusGeometry(0.185, 0.026, 12, 36),
      wooferCone: new THREE.CylinderGeometry(0.175, 0.06, 0.045, 36),
      dustCap: new THREE.SphereGeometry(0.068, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      tweeterRing: new THREE.TorusGeometry(0.088, 0.016, 10, 28),
      tweeterDome: new THREE.SphereGeometry(0.062, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    };

    return makeResourceBundle({
      materials: [woodMat, baffleMat, coneMat, ringMat],
      geometries,
      extra: { woodMat, baffleMat, coneMat, ringMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, woodMat, baffleMat, coneMat, ringMat } = resources;
    const group = new THREE.Group();

    const cabinet = new THREE.Mesh(geometries.cabinet, woodMat);
    group.add(cabinet);

    const baffle = new THREE.Mesh(geometries.baffle, baffleMat);
    baffle.position.y = 0.31;
    group.add(baffle);

    const oneDriver = isOdd && diffType === "one_driver";
    const noDustcap = isOdd && diffType === "no_dustcap";

    // Main woofer
    const wooferZ = oneDriver ? 0.0 : 0.16;
    const wRing = new THREE.Mesh(geometries.wooferRing, ringMat);
    wRing.rotation.x = Math.PI / 2;
    wRing.position.set(0, 0.34, wooferZ);
    group.add(wRing);

    const wCone = new THREE.Mesh(geometries.wooferCone, coneMat);
    wCone.position.set(0, 0.32, wooferZ);
    group.add(wCone);

    if (!noDustcap) {
      const cap = new THREE.Mesh(geometries.dustCap, ringMat);
      cap.position.set(0, 0.315, wooferZ);
      group.add(cap);
    }

    // Upper tweeter
    if (!oneDriver) {
      const tRing = new THREE.Mesh(geometries.tweeterRing, ringMat);
      tRing.rotation.x = Math.PI / 2;
      tRing.position.set(0, 0.338, -0.21);
      group.add(tRing);

      const tDome = new THREE.Mesh(geometries.tweeterDome, coneMat);
      tDome.position.set(0, 0.322, -0.21);
      group.add(tDome);
    }

    return enableShadows(group);
  },
};
