import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const DRUMS_ITEM = {
  id: "drums",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["one_stick", "no_lugs"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.14, 1.14],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#b91c1c"),
      roughness: 0.2,
      metalness: 0.12,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const headMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f5f2e8"),
      roughness: 0.72,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e1e6ed"),
      roughness: 0.16,
      metalness: 0.95,
      envMapIntensity: 1.5,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dca86a"),
      roughness: 0.45,
      metalness: 0.02,
    });

    const geometries = {
      shell: new THREE.CylinderGeometry(0.39, 0.39, 0.32, 44),
      head: new THREE.CylinderGeometry(0.378, 0.378, 0.025, 44),
      rim: new THREE.TorusGeometry(0.39, 0.022, 12, 44),
      lug: new THREE.BoxGeometry(0.036, 0.26, 0.036),
      stickShaft: new THREE.CylinderGeometry(0.018, 0.024, 0.76, 14),
      stickTip: new THREE.SphereGeometry(0.026, 12, 10),
    };

    return makeResourceBundle({
      materials: [shellMat, headMat, chromeMat, woodMat],
      geometries,
      extra: { shellMat, headMat, chromeMat, woodMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, shellMat, headMat, chromeMat, woodMat } = resources;
    const group = new THREE.Group();

    const oneStick = isOdd && diffType === "one_stick";
    const noLugs = isOdd && diffType === "no_lugs";

    const shell = new THREE.Mesh(geometries.shell, shellMat);
    shell.position.y = 0.17;
    group.add(shell);

    const head = new THREE.Mesh(geometries.head, headMat);
    head.position.y = 0.325;
    group.add(head);

    for (const ry of [0.022, 0.338]) {
      const rim = new THREE.Mesh(geometries.rim, chromeMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = ry;
      group.add(rim);
    }

    if (!noLugs) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const lug = new THREE.Mesh(geometries.lug, chromeMat);
        lug.position.set(Math.cos(a) * 0.4, 0.18, Math.sin(a) * 0.4);
        lug.rotation.y = -a;
        group.add(lug);
      }
    }

    const makeStick = (rotY, posY, offsetZ) => {
      const sg = new THREE.Group();
      const shaft = new THREE.Mesh(geometries.stickShaft, woodMat);
      shaft.rotation.z = Math.PI / 2;
      sg.add(shaft);
      const tip = new THREE.Mesh(geometries.stickTip, woodMat);
      tip.position.x = 0.39;
      sg.add(tip);
      sg.rotation.y = rotY;
      sg.position.set(0, posY, offsetZ);
      return sg;
    };

    group.add(makeStick(0.32, 0.365, 0.04));
    if (!oneStick) {
      group.add(makeStick(-0.36, 0.405, -0.04));
    }

    return enableShadows(group);
  },
};
