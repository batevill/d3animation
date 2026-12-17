import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const EARBUDS_ITEM = {
  id: "earbuds",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_lid", "missing_earbud"],
  cellSpacing: { x: 1.2, z: 1.24 },
  contactShadowScale: [1.0, 0.96],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.6,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f4f6f9"),
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const wellMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2a2f38"),
      roughness: 0.65,
      metalness: 0.1,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9dfe6"),
      roughness: 0.18,
      metalness: 0.92,
    });
    const ledMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#22c55e"),
      emissive: new THREE.Color("#16a34a"),
      emissiveIntensity: 0.7,
    });

    const geometries = {
      caseBase: createBeveledBoxGeometry(0.68, 0.34, 0.36, 0.14, 0.05),
      caseLid: createBeveledBoxGeometry(0.68, 0.15, 0.36, 0.14, 0.045),
      bay: createBeveledBoxGeometry(0.56, 0.04, 0.24, 0.08, 0.01),
      earHole: new THREE.CylinderGeometry(0.068, 0.058, 0.06, 20),
      earHead: new THREE.SphereGeometry(0.086, 20, 16),
      earStem: new THREE.CylinderGeometry(0.028, 0.024, 0.16, 16),
      hinge: new THREE.BoxGeometry(0.32, 0.036, 0.025),
      led: new THREE.SphereGeometry(0.018, 12, 10),
    };

    return makeResourceBundle({
      materials: [whiteMat, wellMat, chromeMat, ledMat],
      geometries,
      extra: { whiteMat, wellMat, chromeMat, ledMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, whiteMat, wellMat, chromeMat, ledMat } = resources;
    const outer = new THREE.Group();
    const pod = new THREE.Group();

    const base = new THREE.Mesh(geometries.caseBase, whiteMat);
    pod.add(base);

    const hinge = new THREE.Mesh(geometries.hinge, chromeMat);
    hinge.position.set(0, 0.33, -0.168);
    pod.add(hinge);

    const led = new THREE.Mesh(geometries.led, ledMat);
    led.position.set(0, 0.24, 0.182);
    pod.add(led);

    const isOpen = diffType === "missing_earbud" || (isOdd && diffType === "open_lid");

    if (isOpen) {
      const bay = new THREE.Mesh(geometries.bay, wellMat);
      bay.position.set(0, 0.315, 0);
      pod.add(bay);

      const slots = [-0.15, 0.15];
      const missingRight = isOdd && diffType === "missing_earbud";
      slots.forEach((sx, idx) => {
        const hole = new THREE.Mesh(geometries.earHole, wellMat);
        hole.position.set(sx, 0.33, 0);
        pod.add(hole);

        if (!(missingRight && idx === 1)) {
          const head = new THREE.Mesh(geometries.earHead, whiteMat);
          head.position.set(sx, 0.42, 0.02);
          pod.add(head);

          const stem = new THREE.Mesh(geometries.earStem, whiteMat);
          stem.position.set(sx, 0.36, 0.02);
          pod.add(stem);
        }
      });
    }

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.34, -0.16);
    if (isOpen) lidPivot.rotation.x = -1.65;

    const lid = new THREE.Mesh(geometries.caseLid, whiteMat);
    lid.position.set(0, 0.0, 0.16);
    lidPivot.add(lid);
    pod.add(lidPivot);

    // Tilt forward slightly toward camera so lid seam, earbuds, and green LED show clearly
    pod.rotation.x = 0.34;
    pod.position.set(0, 0.06, 0.02);
    outer.add(pod);
    return enableShadows(outer);
  },
};
