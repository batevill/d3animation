import * as THREE from "three";
import { createBeveledBoxGeometry, createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildCutEraserGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.22, -0.38);
  s.lineTo(0.22, -0.38);
  s.lineTo(0.22, 0.12);
  s.lineTo(0.0, 0.38);
  s.lineTo(-0.22, 0.38);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
}

export const ERASERS_ITEM = {
  id: "erasers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["cut_corner", "no_sleeve"],
  cellSpacing: { x: 1.18, z: 1.24 },
  contactShadowScale: [0.85, 1.22],
  contactShadowRotationY: -0.32,
  contactShadowOpacity: 0.6,
  revealLift: 0.92,
  revealTiltX: 0.25,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const rubberMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f4efe6"),
      roughness: 0.82,
      metalness: 0.01,
      roughnessMap: textures.microRoughness,
    });
    const sleeveMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f5bb5"),
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.25,
      roughnessMap: textures.microRoughness,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8b948"),
      roughness: 0.38,
      metalness: 0.15,
    });

    const geometries = {
      fullBlock: createBeveledBoxGeometry(0.46, 0.185, 0.78, 0.035, 0.018),
      cutBlock: buildCutEraserGeometry(),
      sleeve: createBeveledBoxGeometry(0.485, 0.2, 0.48, 0.028, 0.012),
      band: createBeveledBoxGeometry(0.492, 0.205, 0.055, 0.02, 0.008),
    };

    return makeResourceBundle({
      materials: [rubberMat, sleeveMat, bandMat],
      geometries,
      extra: { rubberMat, sleeveMat, bandMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, rubberMat, sleeveMat, bandMat } = resources;
    const group = new THREE.Group();

    const cutCorner = isOdd && diffType === "cut_corner";
    const block = new THREE.Mesh(cutCorner ? geometries.cutBlock : geometries.fullBlock, rubberMat);
    group.add(block);

    if (!(isOdd && diffType === "no_sleeve")) {
      const sleeve = new THREE.Mesh(geometries.sleeve, sleeveMat);
      sleeve.position.z = 0.15;
      group.add(sleeve);

      const band = new THREE.Mesh(geometries.band, bandMat);
      band.position.z = -0.04;
      group.add(band);
    }

    group.rotation.y = -0.32;
    return enableShadows(group);
  },
};
