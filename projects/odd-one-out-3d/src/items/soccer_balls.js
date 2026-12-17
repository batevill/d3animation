import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

function getPentagonDirs() {
  const dirs = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0)];
  const yRing = 1 / Math.sqrt(5);
  const rRing = 2 / Math.sqrt(5);
  for (let i = 0; i < 5; i++) {
    const a1 = (i / 5) * Math.PI * 2;
    dirs.push(new THREE.Vector3(Math.cos(a1) * rRing, yRing, Math.sin(a1) * rRing).normalize());
    const a2 = ((i + 0.5) / 5) * Math.PI * 2;
    dirs.push(new THREE.Vector3(Math.cos(a2) * rRing, -yRing, Math.sin(a2) * rRing).normalize());
  }
  return dirs;
}

const PENTAGON_DIRS = getPentagonDirs();
const UP = new THREE.Vector3(0, 1, 0);

export const SOCCER_BALLS_ITEM = {
  id: "soccer_balls",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_patches", "missing_top_patch"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.04, 1.04],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.94,
  revealTiltX: 0.25,
  revealSpin: 0.36,

  createSharedResources(textures) {
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f5f6f8"),
      roughness: 0.32,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.1,
    });
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#181b22"),
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.4,
    });

    const geometries = {
      ball: new THREE.SphereGeometry(0.41, 44, 32),
      pentagon: new THREE.CylinderGeometry(0.145, 0.16, 0.024, 5),
    };

    return makeResourceBundle({
      materials: [whiteMat, blackMat],
      geometries,
      extra: { whiteMat, blackMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, whiteMat, blackMat } = resources;
    const group = new THREE.Group();

    const noPatches = isOdd && diffType === "no_patches";
    const missingTop = isOdd && diffType === "missing_top_patch";

    const ball = new THREE.Mesh(geometries.ball, whiteMat);
    ball.position.y = 0.41;
    group.add(ball);

    if (!noPatches) {
      PENTAGON_DIRS.forEach((dir, idx) => {
        if (missingTop && idx === 0) return;
        const patch = new THREE.Mesh(geometries.pentagon, blackMat);
        patch.position.copy(dir).multiplyScalar(0.398).add(new THREE.Vector3(0, 0.41, 0));
        patch.quaternion.setFromUnitVectors(UP, dir);
        group.add(patch);
      });
    }

    return enableShadows(group);
  },
};
