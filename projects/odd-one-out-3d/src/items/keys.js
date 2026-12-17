import * as THREE from "three";
import { enableShadows } from "./itemUtils.js";

function buildKeyGeometry({ hasTeeth = true, hasRing = true } = {}) {
  const shape = new THREE.Shape();
  // Classic octagonal/rounded house key bow (top) + blade (bottom)
  shape.moveTo(-0.23, 0.22);
  shape.quadraticCurveTo(-0.27, 0.56, 0.0, 0.62);
  shape.quadraticCurveTo(0.27, 0.56, 0.23, 0.22);
  shape.lineTo(0.085, 0.14);
  shape.lineTo(0.085, -0.62);
  shape.lineTo(0.015, -0.71);
  shape.lineTo(-0.055, -0.64);

  if (hasTeeth) {
    shape.lineTo(-0.055, -0.53);
    shape.lineTo(-0.155, -0.47);
    shape.lineTo(-0.065, -0.39);
    shape.lineTo(-0.165, -0.31);
    shape.lineTo(-0.06, -0.23);
    shape.lineTo(-0.145, -0.15);
    shape.lineTo(-0.055, -0.07);
  } else {
    shape.lineTo(-0.055, -0.07);
  }

  shape.lineTo(-0.085, 0.14);
  shape.closePath();

  if (hasRing) {
    const hole = new THREE.Path();
    hole.absarc(0, 0.43, 0.082, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeVertexNormals();
  return geo;
}

export const KEYS_ITEM = {
  id: "keys",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_teeth", "no_ring"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.68, 1.56],
  contactShadowRotationY: 0.52,
  contactShadowOpacity: 0.55,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const brassMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfb04a"), // Brushed golden house-key brass
      roughness: 0.24,
      metalness: 0.92,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });

    const geometries = {
      normal: buildKeyGeometry({ hasTeeth: true, hasRing: true }),
      noTeeth: buildKeyGeometry({ hasTeeth: false, hasRing: true }),
      noRing: buildKeyGeometry({ hasTeeth: true, hasRing: false }),
      groove: new THREE.BoxGeometry(0.032, 0.014, 0.62),
    };

    return {
      materials: [brassMaterial],
      brassMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        brassMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, brassMaterial } = resources;
    const group = new THREE.Group();

    let geo = geometries.normal;
    if (isOdd && diffType === "no_teeth") geo = geometries.noTeeth;
    else if (isOdd && diffType === "no_ring") geo = geometries.noRing;

    const key = new THREE.Mesh(geo, brassMaterial);
    key.rotation.y = -0.52;
    group.add(key);

    const groove = new THREE.Mesh(geometries.groove, brassMaterial);
    groove.position.set(0.015, 0.075, 0.26);
    key.add(groove);

    return enableShadows(group);
  },
};
