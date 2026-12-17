import * as THREE from "three";
import { createBeveledBoxGeometry, createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildRingEndGeo(closed = true) {
  const s = new THREE.Shape();
  if (closed) {
    s.absarc(0, 0, 0.175, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.095, 0, Math.PI * 2, true);
    s.holes.push(hole);
  } else {
    s.absarc(0, 0, 0.175, Math.PI * 0.72, Math.PI * 2.28, false);
    s.lineTo(0.08, -0.06);
    s.absarc(0, 0, 0.095, Math.PI * 2.25, Math.PI * 0.75, true);
    s.closePath();
  }
  return createFlatExtrudeGeometry(s, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 24,
  });
}

function buildOpenJawGeo(hasGap = true) {
  const s = new THREE.Shape();
  if (!hasGap) {
    s.absarc(0, 0, 0.19, 0, Math.PI * 2, false);
  } else {
    s.absarc(0, 0, 0.19, -Math.PI * 0.28, Math.PI * 1.28, false);
    s.lineTo(-0.09, -0.06);
    s.absarc(0, 0, 0.1, Math.PI * 1.25, -Math.PI * 0.25, true);
    s.closePath();
  }
  return createFlatExtrudeGeometry(s, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 24,
  });
}

export const WRENCHES_ITEM = {
  id: "wrenches",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_both_ends", "no_jaw_gap"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.54, 1.72],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.56,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde3eb"),
      roughness: 0.2,
      metalness: 0.95,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const geometries = {
      shank: createBeveledBoxGeometry(0.115, 0.055, 0.86, 0.025, 0.01),
      closedRing: buildRingEndGeo(true),
      openEndAlt: buildRingEndGeo(false),
      openJaw: buildOpenJawGeo(true),
      closedJaw: buildOpenJawGeo(false),
    };

    return makeResourceBundle({
      materials: [chromeMat],
      geometries,
      extra: { chromeMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, chromeMat } = resources;
    const group = new THREE.Group();

    const openBoth = isOdd && diffType === "open_both_ends";
    const noJaw = isOdd && diffType === "no_jaw_gap";

    const shank = new THREE.Mesh(geometries.shank, chromeMat);
    group.add(shank);

    const topEnd = new THREE.Mesh(noJaw ? geometries.closedJaw : geometries.openJaw, chromeMat);
    topEnd.position.set(0, 0, -0.44);
    group.add(topEnd);

    const botEnd = new THREE.Mesh(openBoth ? geometries.openEndAlt : geometries.closedRing, chromeMat);
    botEnd.position.set(0, 0, 0.44);
    group.add(botEnd);

    group.rotation.y = -0.54;
    return enableShadows(group);
  },
};
