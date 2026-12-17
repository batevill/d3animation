import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildSpoonBowlGeo(withHole = false) {
  const s = new THREE.Shape();
  s.absellipse(0, -0.34, 0.19, 0.25, 0, Math.PI * 2, false, 0);
  if (withHole) {
    const hole = new THREE.Path();
    hole.absellipse(0, -0.34, 0.085, 0.105, 0, Math.PI * 2, true, 0);
    s.holes.push(hole);
  }
  return createFlatExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 24,
  });
}

function buildHandleGeo(short = false) {
  const s = new THREE.Shape();
  const topY = short ? 0.22 : 0.64;
  s.moveTo(-0.032, -0.1);
  s.lineTo(-0.028, 0.15);
  s.quadraticCurveTo(-0.055, topY * 0.78, -0.052, topY);
  s.quadraticCurveTo(0, topY + 0.055, 0.052, topY);
  s.quadraticCurveTo(0.055, topY * 0.78, 0.028, 0.15);
  s.lineTo(0.032, -0.1);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

export const SPOONS_ITEM = {
  id: "spoons",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["holed_bowl", "short_handle"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.54, 1.66],
  contactShadowRotationY: 0.5,
  contactShadowOpacity: 0.52,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e3e8ef"),
      roughness: 0.16,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const bowlRimGeo = new THREE.TorusGeometry(0.185, 0.02, 12, 36);
    bowlRimGeo.scale(1.0, 1.32, 1.0);

    const geometries = {
      bowlSolid: buildSpoonBowlGeo(false),
      bowlHoled: buildSpoonBowlGeo(true),
      bowlRim: bowlRimGeo,
      handleLong: buildHandleGeo(false),
      handleShort: buildHandleGeo(true),
    };

    return makeResourceBundle({
      materials: [steelMat],
      geometries,
      extra: { steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat } = resources;
    const group = new THREE.Group();

    const holed = isOdd && diffType === "holed_bowl";
    const shortHandle = isOdd && diffType === "short_handle";

    const bowl = new THREE.Mesh(holed ? geometries.bowlHoled : geometries.bowlSolid, steelMat);
    group.add(bowl);

    const rim = new THREE.Mesh(geometries.bowlRim, steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.036, 0.34);
    group.add(rim);

    const handle = new THREE.Mesh(shortHandle ? geometries.handleShort : geometries.handleLong, steelMat);
    handle.position.y = 0.015;
    group.add(handle);

    group.rotation.y = -0.5;
    group.position.z = 0.08;
    return enableShadows(group);
  },
};
