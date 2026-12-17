import * as THREE from "three";
import { createFlatExtrudeGeometry, createRoundedRectShape, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildBoardGeometry(withHole = true) {
  const s = createRoundedRectShape(0.64, 0.88, 0.1);
  if (withHole) {
    const hole = new THREE.Path();
    hole.absarc(0, 0.31, 0.068, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  return createFlatExtrudeGeometry(s, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 20,
  });
}

function buildGrooveGeo() {
  const outer = createRoundedRectShape(0.52, 0.54, 0.06);
  const inner = createRoundedRectShape(0.47, 0.49, 0.045);
  outer.holes.push(inner);
  return createFlatExtrudeGeometry(outer, {
    depth: 0.012,
    bevelEnabled: false,
    curveSegments: 16,
  });
}

export const CUTTING_BOARDS_ITEM = {
  id: "cutting_boards",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_hole", "no_groove"],
  cellSpacing: { x: 1.22, z: 1.28 },
  contactShadowScale: [0.92, 1.24],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.25,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfa069"),
      roughness: 0.58,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.7,
    });
    const grooveMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#966838"),
      roughness: 0.72,
      metalness: 0.02,
    });

    const geometries = {
      boardWithHole: buildBoardGeometry(true),
      boardNoHole: buildBoardGeometry(false),
      groove: buildGrooveGeo(),
    };

    return makeResourceBundle({
      materials: [woodMat, grooveMat],
      geometries,
      extra: { woodMat, grooveMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, woodMat, grooveMat } = resources;
    const group = new THREE.Group();

    const noHole = isOdd && diffType === "no_hole";
    const noGroove = isOdd && diffType === "no_groove";

    const board = new THREE.Mesh(noHole ? geometries.boardNoHole : geometries.boardWithHole, woodMat);
    group.add(board);

    if (!noGroove) {
      const groove = new THREE.Mesh(geometries.groove, grooveMat);
      groove.position.set(0, 0.096, 0.1);
      group.add(groove);
    }

    return enableShadows(group);
  },
};
