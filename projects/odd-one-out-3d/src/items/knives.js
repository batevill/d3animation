import * as THREE from "three";
import { createBeveledBoxGeometry, createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildKnifeBladeGeo(blunt = false) {
  const s = new THREE.Shape();
  s.moveTo(-0.08, -0.08);
  s.lineTo(0.08, -0.08);
  if (blunt) {
    s.lineTo(0.075, 0.42);
    s.lineTo(-0.04, 0.46);
  } else {
    s.lineTo(0.072, 0.46);
    s.quadraticCurveTo(0.04, 0.66, -0.06, 0.72);
    s.lineTo(-0.08, 0.56);
  }
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
}

export const KNIVES_ITEM = {
  id: "knives",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["blunt_tip", "no_rivets"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.46, 1.72],
  contactShadowRotationY: 0.52,
  contactShadowOpacity: 0.54,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e0e6ed"),
      roughness: 0.16,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#21242b"),
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.45,
      roughnessMap: textures.microRoughness,
    });

    const geometries = {
      sharpBlade: buildKnifeBladeGeo(false),
      bluntBlade: buildKnifeBladeGeo(true),
      handle: createBeveledBoxGeometry(0.14, 0.095, 0.56, 0.05, 0.018),
      bolster: createBeveledBoxGeometry(0.145, 0.08, 0.075, 0.025, 0.01),
      rivet: new THREE.CylinderGeometry(0.022, 0.022, 0.1, 16),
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

    const blunt = isOdd && diffType === "blunt_tip";
    const noRivets = isOdd && diffType === "no_rivets";

    const blade = new THREE.Mesh(blunt ? geometries.bluntBlade : geometries.sharpBlade, steelMat);
    blade.position.set(0, 0.032, -0.06);
    group.add(blade);

    const bolster = new THREE.Mesh(geometries.bolster, steelMat);
    bolster.position.set(0, 0.008, 0.05);
    group.add(bolster);

    const handle = new THREE.Mesh(geometries.handle, handleMat);
    handle.position.set(0, 0, 0.34);
    group.add(handle);

    if (!noRivets) {
      for (const rz of [0.18, 0.34, 0.5]) {
        const rivet = new THREE.Mesh(geometries.rivet, steelMat);
        rivet.position.set(0, 0.05, rz);
        group.add(rivet);
      }
    }

    group.rotation.y = -0.52;
    group.position.z = 0.08;
    return enableShadows(group);
  },
};
