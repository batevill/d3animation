import * as THREE from "three";
import { computeSeamlessNormals, createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildTiltedGlassGeo() {
  const geo = new THREE.CylinderGeometry(0.32, 0.25, 0.66, 40, 1, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > 0) {
      const x = pos.getX(i);
      pos.setY(i, y - x * 0.72 - 0.06);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export const GLASSES_ITEM = {
  id: "glasses",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["half_empty", "tilted_rim"],
  cellSpacing: { x: 1.22, z: 1.24 },
  contactShadowScale: [0.95, 0.95],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.58,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.35,

  createSharedResources() {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dff3fa"),
      roughness: 0.08,
      metalness: 0.02,
      transparent: true,
      opacity: 0.46,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
    });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2ba8e6"),
      roughness: 0.12,
      metalness: 0.02,
      transparent: true,
      opacity: 0.78,
      clearcoat: 0.9,
      envMapIntensity: 1.35,
    });

    const outerGlassGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.25, 0.0],
        [0.32, 0.66],
        [0.302, 0.66],
        [0.232, 0.06],
        [0.0, 0.06],
      ],
      48
    );

    const baseGlassGeo = computeSeamlessNormals(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 40));

    const geometries = {
      fullGlass: outerGlassGeo,
      tiltedWall: buildTiltedGlassGeo(),
      baseGlass: baseGlassGeo,
      rimRing: new THREE.TorusGeometry(0.31, 0.015, 10, 44),
      waterFull: new THREE.CylinderGeometry(0.288, 0.234, 0.46, 36),
      waterHalf: new THREE.CylinderGeometry(0.255, 0.234, 0.16, 36),
      meniscusFull: new THREE.TorusGeometry(0.286, 0.012, 8, 36),
      meniscusHalf: new THREE.TorusGeometry(0.254, 0.012, 8, 36),
    };

    return makeResourceBundle({
      materials: [glassMat, waterMat],
      geometries,
      extra: { glassMat, waterMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, glassMat, waterMat } = resources;
    const outer = new THREE.Group();
    const group = new THREE.Group();

    const halfEmpty = isOdd && diffType === "half_empty";
    const tiltedRim = isOdd && diffType === "tilted_rim";

    const water = new THREE.Mesh(halfEmpty ? geometries.waterHalf : geometries.waterFull, waterMat);
    water.position.y = halfEmpty ? 0.14 : 0.29;
    group.add(water);

    const meniscus = new THREE.Mesh(halfEmpty ? geometries.meniscusHalf : geometries.meniscusFull, waterMat);
    meniscus.rotation.x = Math.PI / 2;
    meniscus.position.y = halfEmpty ? 0.22 : 0.52;
    group.add(meniscus);

    if (tiltedRim) {
      const base = new THREE.Mesh(geometries.baseGlass, glassMat);
      base.position.y = 0.03;
      group.add(base);

      const wall = new THREE.Mesh(geometries.tiltedWall, glassMat);
      wall.position.y = 0.33;
      wall.rotation.y = 0.25;
      group.add(wall);
    } else {
      const glass = new THREE.Mesh(geometries.fullGlass, glassMat);
      group.add(glass);

      const rim = new THREE.Mesh(geometries.rimRing, glassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.66;
      group.add(rim);
    }

    group.rotation.x = 0.42;
    group.position.set(0, 0.1, -0.06);
    outer.add(group);
    return enableShadows(outer);
  },
};
