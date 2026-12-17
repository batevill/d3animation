import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const TENNIS_RACKETS_ITEM = {
  id: "tennis_rackets",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_strings", "no_grip_band"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.85, 1.72],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.54,
  revealLift: 1.04,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.9,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f232c"),
      roughness: 0.72,
    });
    const stringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f5f5f4"),
      roughness: 0.4,
      metalness: 0.1,
    });

    const headGeo = new THREE.TorusGeometry(0.28, 0.032, 12, 44);
    headGeo.scale(0.92, 1.18, 1.0);

    const geometries = {
      head: headGeo,
      throatLeg: new THREE.CylinderGeometry(0.022, 0.026, 0.24, 14),
      shaft: new THREE.CylinderGeometry(0.028, 0.028, 0.22, 16),
      grip: new THREE.CylinderGeometry(0.044, 0.048, 0.36, 18),
      stringV: new THREE.CylinderGeometry(0.0045, 0.0045, 0.58, 6),
      stringH: new THREE.CylinderGeometry(0.0045, 0.0045, 0.48, 6),
    };

    return makeResourceBundle({
      materials: [frameMat, gripMat, stringMat],
      geometries,
      extra: { frameMat, gripMat, stringMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, frameMat, gripMat, stringMat } = resources;
    const group = new THREE.Group();

    const noStrings = isOdd && diffType === "no_strings";
    const noGrip = isOdd && diffType === "no_grip_band";

    const head = new THREE.Mesh(geometries.head, frameMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.042, -0.22);
    group.add(head);

    if (!noStrings) {
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.062;
        const lenScale = Math.sqrt(Math.max(0.25, 1 - (x / 0.25) ** 2));
        const sv = new THREE.Mesh(geometries.stringV, stringMat);
        sv.rotation.x = Math.PI / 2;
        sv.scale.y = lenScale;
        sv.position.set(x, 0.042, -0.22);
        group.add(sv);
      }
      for (let j = -3; j <= 3; j++) {
        const z = -0.22 + j * 0.072;
        const lenScale = Math.sqrt(Math.max(0.25, 1 - ((j * 0.072) / 0.31) ** 2));
        const sh = new THREE.Mesh(geometries.stringH, stringMat);
        sh.rotation.z = Math.PI / 2;
        sh.scale.y = lenScale;
        sh.position.set(0, 0.042, z);
        group.add(sh);
      }
    }

    for (const dir of [-1, 1]) {
      const leg = new THREE.Mesh(geometries.throatLeg, frameMat);
      leg.rotation.x = Math.PI / 2;
      leg.rotation.z = dir * 0.38;
      leg.position.set(dir * 0.055, 0.042, 0.16);
      group.add(leg);
    }

    const shaft = new THREE.Mesh(geometries.shaft, frameMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0.042, 0.34);
    group.add(shaft);

    if (!noGrip) {
      const grip = new THREE.Mesh(geometries.grip, gripMat);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(0, 0.042, 0.48);
      group.add(grip);
    }

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
