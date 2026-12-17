import * as THREE from "three";
import { computeSeamlessNormals, createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildPlateRimGeo(chipped = false) {
  const pts = [
    [0.25, 0.02],
    [0.34, 0.03],
    [0.44, 0.095],
    [0.46, 0.105],
    [0.445, 0.118],
    [0.33, 0.055],
    [0.25, 0.045],
  ];
  const vecs = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  if (chipped) {
    const geo = new THREE.LatheGeometry(vecs, 56, 0.28, Math.PI * 1.84);
    geo.computeVertexNormals();
    return geo;
  }
  return computeSeamlessNormals(new THREE.LatheGeometry(vecs, 64));
}

export const PLATES_ITEM = {
  id: "plates",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["chipped_rim", "no_gold_rim"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.14, 1.14],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.9,
  revealTiltX: 0.3,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const porcelainMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f6f4ee"),
      roughness: 0.12,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfae44"),
      roughness: 0.22,
      metalness: 0.92,
      envMapIntensity: 1.45,
    });

    const centerGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.26, 0.0],
        [0.28, 0.048],
        [0.25, 0.052],
        [0.0, 0.048],
      ],
      56
    );

    const geometries = {
      center: centerGeo,
      fullRim: buildPlateRimGeo(false),
      chippedRim: buildPlateRimGeo(true),
      goldRingFull: new THREE.TorusGeometry(0.442, 0.0085, 8, 64),
      goldRingChipped: new THREE.TorusGeometry(0.442, 0.0085, 8, 56, Math.PI * 1.84),
    };

    return makeResourceBundle({
      materials: [porcelainMat, goldMat],
      geometries,
      extra: { porcelainMat, goldMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, porcelainMat, goldMat } = resources;
    const group = new THREE.Group();

    const chipped = isOdd && diffType === "chipped_rim";
    const noGold = isOdd && diffType === "no_gold_rim";

    const center = new THREE.Mesh(geometries.center, porcelainMat);
    group.add(center);

    const rim = new THREE.Mesh(chipped ? geometries.chippedRim : geometries.fullRim, porcelainMat);
    if (chipped) rim.rotation.y = 0.65;
    group.add(rim);

    if (!noGold) {
      const gold = new THREE.Mesh(chipped ? geometries.goldRingChipped : geometries.goldRingFull, goldMat);
      gold.rotation.x = Math.PI / 2;
      gold.position.y = 0.112;
      if (chipped) gold.rotation.z = -(0.65 + 0.28 + Math.PI * 1.5);
      if (!chipped) group.add(gold);
    }

    return enableShadows(group);
  },
};
