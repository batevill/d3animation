import * as THREE from "three";
import { enableShadows } from "./itemUtils.js";

function buildButtonDiscGeometry(holePositions) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.39, 0, Math.PI * 2, false);

  for (const [hx, hy] of holePositions) {
    const hole = new THREE.Path();
    hole.absarc(hx, hy, 0.048, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 3,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeVertexNormals();
  return geo;
}

export const BUTTONS_ITEM = {
  id: "buttons",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["two_holes", "no_holes"],
  cellSpacing: { x: 1.06, z: 1.06 },
  contactShadowScale: [1.0, 1.0],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.88,
  revealTiltX: 0.25,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const resinMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e8dfd1"), // Warm glossy pearl-ivory coat button
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });

    const d = 0.115;
    const geometries = {
      discFour: buildButtonDiscGeometry([[-d, -d], [d, -d], [d, d], [-d, d]]),
      discTwo: buildButtonDiscGeometry([[-d * 1.05, 0], [d * 1.05, 0]]),
      discZero: buildButtonDiscGeometry([]),
      rim: new THREE.TorusGeometry(0.382, 0.036, 14, 48),
    };

    return {
      materials: [resinMaterial],
      resinMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        resinMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, resinMaterial } = resources;
    const group = new THREE.Group();

    let discGeo = geometries.discFour;
    if (isOdd && diffType === "two_holes") discGeo = geometries.discTwo;
    else if (isOdd && diffType === "no_holes") discGeo = geometries.discZero;

    const disc = new THREE.Mesh(discGeo, resinMaterial);
    group.add(disc);

    const rim = new THREE.Mesh(geometries.rim, resinMaterial);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.098;
    group.add(rim);

    return enableShadows(group);
  },
};
