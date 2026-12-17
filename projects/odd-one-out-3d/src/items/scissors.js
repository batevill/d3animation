import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildBladeGeometry(mirror = false) {
  const s = new THREE.Shape();
  const dir = mirror ? -1 : 1;
  s.moveTo(0, -0.04);
  s.lineTo(0.055 * dir, -0.04);
  s.lineTo(0.048 * dir, 0.52);
  s.quadraticCurveTo(0.02 * dir, 0.62, 0.0, 0.64);
  s.lineTo(-0.015 * dir, 0.25);
  s.lineTo(-0.02 * dir, -0.18);
  s.lineTo(0.025 * dir, -0.18);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
}

function buildHandleLoopGeometry(mirror = false) {
  const s = new THREE.Shape();
  const cx = mirror ? -0.145 : 0.145;
  const cy = -0.36;
  const rx = 0.13;
  const ry = 0.19;
  s.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, 0);

  const hole = new THREE.Path();
  hole.absellipse(cx, cy, rx * 0.56, ry * 0.58, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);

  return createFlatExtrudeGeometry(s, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 20,
  });
}

export const SCISSORS_ITEM = {
  id: "scissors",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_loop", "open_blades"],
  cellSpacing: { x: 1.24, z: 1.34 },
  contactShadowScale: [0.76, 1.56],
  contactShadowRotationY: -0.4,
  contactShadowOpacity: 0.54,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce2e9"),
      roughness: 0.18,
      metalness: 0.94,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d42c38"),
      roughness: 0.26,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.2,
    });

    const geometries = {
      bladeA: buildBladeGeometry(false),
      bladeB: buildBladeGeometry(true),
      loopA: buildHandleLoopGeometry(false),
      loopB: buildHandleLoopGeometry(true),
      shank: new THREE.BoxGeometry(0.045, 0.036, 0.16),
      pivot: new THREE.CylinderGeometry(0.028, 0.028, 0.056, 18),
    };

    return makeResourceBundle({
      materials: [steelMat, handleMat],
      geometries,
      extra: { steelMat, handleMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat, handleMat } = resources;
    const group = new THREE.Group();

    const openBlades = isOdd && diffType === "open_blades";
    const missingLoop = isOdd && diffType === "missing_loop";
    const spread = openBlades ? 0.34 : 0.04;

    const halfA = new THREE.Group();
    halfA.rotation.y = spread;
    const bladeA = new THREE.Mesh(geometries.bladeA, steelMat);
    bladeA.position.y = 0.014;
    halfA.add(bladeA);
    const shankA = new THREE.Mesh(geometries.shank, handleMat);
    shankA.position.set(0.045, 0.032, 0.21);
    shankA.rotation.y = 0.25;
    halfA.add(shankA);
    const loopA = new THREE.Mesh(geometries.loopA, handleMat);
    loopA.position.y = 0.005;
    halfA.add(loopA);
    group.add(halfA);

    const halfB = new THREE.Group();
    halfB.rotation.y = -spread;
    const bladeB = new THREE.Mesh(geometries.bladeB, steelMat);
    bladeB.position.y = 0.0;
    halfB.add(bladeB);
    const shankB = new THREE.Mesh(geometries.shank, handleMat);
    shankB.position.set(-0.045, 0.032, 0.21);
    shankB.rotation.y = -0.25;
    halfB.add(shankB);
    if (!missingLoop) {
      const loopB = new THREE.Mesh(geometries.loopB, handleMat);
      loopB.position.y = 0.005;
      halfB.add(loopB);
    }
    group.add(halfB);

    const pivot = new THREE.Mesh(geometries.pivot, steelMat);
    pivot.position.set(0, 0.028, 0.0);
    group.add(pivot);

    group.rotation.y = -0.4;
    group.position.z = -0.06;
    return enableShadows(group);
  },
};
