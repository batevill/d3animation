import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildNutGeo({ hex = true, hasHole = true } = {}) {
  const s = new THREE.Shape();
  if (hex) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * 0.4;
      const y = Math.sin(a) * 0.4;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
  } else {
    s.absarc(0, 0, 0.39, 0, Math.PI * 2, false);
  }

  if (hasHole) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.175, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }

  return createFlatExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 24,
  });
}

export const NUTS_ITEM = {
  id: "nuts",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["no_hole", "round_outer"],
  cellSpacing: { x: 1.06, z: 1.06 },
  contactShadowScale: [0.96, 0.96],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.36,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce2ea"),
      roughness: 0.18,
      metalness: 0.95,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const geometries = {
      normal: buildNutGeo({ hex: true, hasHole: true }),
      noHole: buildNutGeo({ hex: true, hasHole: false }),
      roundOuter: buildNutGeo({ hex: false, hasHole: true }),
      threadRing: new THREE.TorusGeometry(0.175, 0.014, 10, 32),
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

    const noHole = isOdd && diffType === "no_hole";
    const roundOuter = isOdd && diffType === "round_outer";

    let geo = geometries.normal;
    if (noHole) geo = geometries.noHole;
    else if (roundOuter) geo = geometries.roundOuter;

    const nut = new THREE.Mesh(geo, steelMat);
    group.add(nut);

    if (!noHole) {
      for (const ty of [0.09, 0.17]) {
        const ring = new THREE.Mesh(geometries.threadRing, steelMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ty;
        group.add(ring);
      }
    }

    return enableShadows(group);
  },
};
