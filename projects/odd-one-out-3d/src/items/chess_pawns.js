import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildPawnGeo(hasCollar = true) {
  const pts = [
    [0.0, 0.0],
    [0.24, 0.0],
    [0.24, 0.06],
    [0.2, 0.1],
    [0.21, 0.13],
    [0.14, 0.17],
    [0.095, 0.34],
    [0.078, 0.48],
  ];
  if (hasCollar) {
    pts.push([0.135, 0.51], [0.135, 0.545], [0.072, 0.57]);
  } else {
    pts.push([0.072, 0.57]);
  }
  pts.push([0.0, 0.57]);
  return createLatheGeometry(pts, 48);
}

export const CHESS_PAWNS_ITEM = {
  id: "chess_pawns",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_finial", "no_collar"],
  cellSpacing: { x: 1.18, z: 1.24 },
  contactShadowScale: [0.85, 1.12],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const woodMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#ecd8b4"),
      roughness: 0.24,
      metalness: 0.03,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });

    const geometries = {
      bodyWithCollar: buildPawnGeo(true),
      bodyNoCollar: buildPawnGeo(false),
      finial: new THREE.SphereGeometry(0.135, 32, 24),
    };

    return makeResourceBundle({
      materials: [woodMat],
      geometries,
      extra: { woodMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, woodMat } = resources;
    const outer = new THREE.Group();
    const pawn = new THREE.Group();

    const noFinial = isOdd && diffType === "no_finial";
    const noCollar = isOdd && diffType === "no_collar";

    const body = new THREE.Mesh(noCollar ? geometries.bodyNoCollar : geometries.bodyWithCollar, woodMat);
    pawn.add(body);

    if (!noFinial) {
      const finial = new THREE.Mesh(geometries.finial, woodMat);
      finial.position.y = 0.685;
      pawn.add(finial);
    }

    // Tilt gracefully forward toward camera so classic turned pawn silhouette is instantly legible
    pawn.rotation.x = 0.68;
    pawn.position.set(0, 0.18, -0.14);
    outer.add(pawn);
    return enableShadows(outer);
  },
};
