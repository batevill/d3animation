import * as THREE from "three";
import { createFlatExtrudeGeometry, createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildPullTabGeo() {
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.068, 0.115, 0, Math.PI * 2, false, 0);
  const hole = new THREE.Path();
  hole.absellipse(0, -0.04, 0.036, 0.042, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return createFlatExtrudeGeometry(s, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 16,
  });
}

export const CANS_ITEM = {
  id: "cans",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_tab", "opened_hole"],
  cellSpacing: { x: 1.2, z: 1.22 },
  contactShadowScale: [0.96, 0.96],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.36,

  createSharedResources(textures) {
    const canMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c92a2a"),
      roughness: 0.2,
      metalness: 0.55,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.35,
    });
    const alumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e3e8ee"),
      roughness: 0.18,
      metalness: 0.94,
      envMapIntensity: 1.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#14171c"),
      roughness: 0.85,
    });

    const lidGeo = createLatheGeometry(
      [
        [0.0, 0.56],
        [0.24, 0.56],
        [0.275, 0.6],
        [0.295, 0.6],
        [0.295, 0.55],
        [0.31, 0.52],
        [0.31, 0.5],
        [0.27, 0.5],
      ],
      48
    );

    const baseGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.27, 0.0],
        [0.31, 0.05],
        [0.31, 0.51],
        [0.0, 0.51],
      ],
      48
    );

    const geometries = {
      body: baseGeo,
      lid: lidGeo,
      pullTab: buildPullTabGeo(),
      rivet: new THREE.CylinderGeometry(0.022, 0.022, 0.022, 16),
      hole: new THREE.CylinderGeometry(0.072, 0.072, 0.014, 24),
    };

    return makeResourceBundle({
      materials: [canMat, alumMat, darkMat],
      geometries,
      extra: { canMat, alumMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, canMat, alumMat, darkMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, canMat);
    group.add(body);

    const lid = new THREE.Mesh(geometries.lid, alumMat);
    group.add(lid);

    const rivet = new THREE.Mesh(geometries.rivet, alumMat);
    rivet.position.set(0, 0.565, 0.01);
    group.add(rivet);

    const opened = isOdd && diffType === "opened_hole";
    if (opened) {
      const openHole = new THREE.Mesh(geometries.hole, darkMat);
      openHole.scale.set(1.2, 1, 0.8);
      openHole.position.set(0, 0.563, 0.11);
      group.add(openHole);
    }

    if (!(isOdd && diffType === "no_tab")) {
      const tab = new THREE.Mesh(geometries.pullTab, alumMat);
      tab.position.set(0, 0.568, -0.05);
      if (opened) {
        tab.rotation.x = -0.65;
        tab.position.set(0, 0.62, -0.07);
      }
      group.add(tab);
    }

    return enableShadows(group);
  },
};
