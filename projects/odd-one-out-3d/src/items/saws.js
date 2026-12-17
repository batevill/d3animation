import * as THREE from "three";
import { createFlatExtrudeGeometry, createRoundedRectShape, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildSawBladeGeo(hasTeeth = true) {
  const s = new THREE.Shape();
  s.moveTo(-0.08, -0.14);
  s.lineTo(0.62, -0.07);
  s.lineTo(0.6, 0.14);
  if (hasTeeth) {
    const teeth = 11;
    for (let i = teeth - 1; i >= 0; i--) {
      const x1 = -0.02 + (i + 0.5) * (0.62 / teeth);
      const x0 = -0.02 + i * (0.62 / teeth);
      s.lineTo(x1, 0.195);
      s.lineTo(x0, 0.145);
    }
  } else {
    s.lineTo(-0.02, 0.145);
  }
  s.lineTo(-0.08, 0.14);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: false,
  });
}

function buildSawHandleGeo(hasHole = true) {
  const s = new THREE.Shape();
  s.moveTo(-0.32, -0.18);
  s.lineTo(-0.04, -0.18);
  s.lineTo(-0.04, 0.18);
  s.lineTo(-0.32, 0.18);
  s.quadraticCurveTo(-0.38, 0, -0.32, -0.18);
  s.closePath();

  if (hasHole) {
    const hole = createRoundedRectShape(0.14, 0.2, 0.04);
    const translated = new THREE.Path(hole.getPoints().map((p) => new THREE.Vector2(p.x - 0.19, p.y)));
    s.holes.push(translated);
  }

  return createFlatExtrudeGeometry(s, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
}

export const SAWS_ITEM = {
  id: "saws",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_teeth", "no_handle_hole"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.85, 1.56],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.56,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const bladeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce3eb"),
      roughness: 0.2,
      metalness: 0.94,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b86b35"),
      roughness: 0.52,
      metalness: 0.03,
      roughnessMap: textures.microRoughness,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e0b248"),
      roughness: 0.22,
      metalness: 0.9,
    });

    const geometries = {
      toothedBlade: buildSawBladeGeo(true),
      smoothBlade: buildSawBladeGeo(false),
      handleHoled: buildSawHandleGeo(true),
      handleSolid: buildSawHandleGeo(false),
      rivet: new THREE.CylinderGeometry(0.022, 0.022, 0.088, 16),
    };

    return makeResourceBundle({
      materials: [bladeMat, woodMat, brassMat],
      geometries,
      extra: { bladeMat, woodMat, brassMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bladeMat, woodMat, brassMat } = resources;
    const group = new THREE.Group();

    const noTeeth = isOdd && diffType === "no_teeth";
    const noHole = isOdd && diffType === "no_handle_hole";

    const blade = new THREE.Mesh(noTeeth ? geometries.smoothBlade : geometries.toothedBlade, bladeMat);
    blade.position.y = 0.034;
    group.add(blade);

    const handle = new THREE.Mesh(noHole ? geometries.handleSolid : geometries.handleHoled, woodMat);
    group.add(handle);

    for (const rz of [-0.08, 0.08]) {
      const r = new THREE.Mesh(geometries.rivet, brassMat);
      r.position.set(-0.08, 0.048, rz);
      group.add(r);
    }

    group.rotation.y = 0.62;
    group.position.x = -0.1;
    return enableShadows(group);
  },
};
