import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildControllerShellGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.24, 0.14);
  s.lineTo(0.24, 0.14);
  s.quadraticCurveTo(0.42, 0.14, 0.45, -0.05);
  s.quadraticCurveTo(0.48, -0.34, 0.36, -0.38);
  s.quadraticCurveTo(0.27, -0.39, 0.19, -0.17);
  s.lineTo(-0.19, -0.17);
  s.quadraticCurveTo(-0.27, -0.39, -0.36, -0.38);
  s.quadraticCurveTo(-0.48, -0.34, -0.45, -0.05);
  s.quadraticCurveTo(-0.42, 0.14, -0.24, 0.14);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 16,
  });
}

export const GAMEPADS_ITEM = {
  id: "gamepads",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_stick", "missing_button"],
  cellSpacing: { x: 1.24, z: 1.2 },
  contactShadowScale: [1.18, 0.88],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f0f3f7"),
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.82,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f242e"),
      roughness: 0.45,
      metalness: 0.12,
    });
    const btnColors = ["#22c55e", "#ef4444", "#3b82f6", "#eab308"];
    const btnMats = btnColors.map(
      (hex) => new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.26, metalness: 0.05 })
    );

    const geometries = {
      shell: buildControllerShellGeo(),
      stickSocket: new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24),
      stickStem: new THREE.CylinderGeometry(0.026, 0.026, 0.07, 16),
      stickCap: new THREE.CylinderGeometry(0.064, 0.058, 0.032, 24),
      dpadBar: new THREE.BoxGeometry(0.14, 0.03, 0.046),
      faceBtn: new THREE.CylinderGeometry(0.032, 0.032, 0.032, 20),
    };

    return makeResourceBundle({
      materials: [shellMat, darkMat, ...btnMats],
      geometries,
      extra: { shellMat, darkMat, btnMats },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, shellMat, darkMat, btnMats } = resources;
    const group = new THREE.Group();

    const shell = new THREE.Mesh(geometries.shell, shellMat);
    group.add(shell);

    const missingStick = isOdd && diffType === "missing_stick";
    const missingBtn = isOdd && diffType === "missing_button";

    // D-pad on left
    const d1 = new THREE.Mesh(geometries.dpadBar, darkMat);
    d1.position.set(-0.24, 0.23, -0.02);
    group.add(d1);

    const d2 = new THREE.Mesh(geometries.dpadBar, darkMat);
    d2.rotation.y = Math.PI / 2;
    d2.position.set(-0.24, 0.23, -0.02);
    group.add(d2);

    // Twin analog thumbsticks
    const stickPositions = [
      [-0.12, 0.09],
      [0.12, 0.09],
    ];
    stickPositions.forEach(([sx, sz], idx) => {
      const socket = new THREE.Mesh(geometries.stickSocket, darkMat);
      socket.position.set(sx, 0.225, sz);
      group.add(socket);

      if (!(missingStick && idx === 1)) {
        const stem = new THREE.Mesh(geometries.stickStem, darkMat);
        stem.position.set(sx, 0.255, sz);
        group.add(stem);

        const cap = new THREE.Mesh(geometries.stickCap, darkMat);
        cap.position.set(sx, 0.292, sz);
        group.add(cap);
      }
    });

    // 4 colorful ABXY face buttons
    const btnOffsets = [
      [0.24, 0.04],
      [0.31, -0.02],
      [0.17, -0.02],
      [0.24, -0.08],
    ];
    btnOffsets.forEach(([bx, bz], idx) => {
      if (missingBtn && idx === 1) return;
      const btn = new THREE.Mesh(geometries.faceBtn, btnMats[idx]);
      btn.position.set(bx, 0.235, bz);
      group.add(btn);
    });

    group.position.z = 0.08;
    return enableShadows(group);
  },
};
