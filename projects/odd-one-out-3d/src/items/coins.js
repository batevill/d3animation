import * as THREE from "three";
import { computeSeamlessNormals, enableShadows } from "./itemUtils.js";

function buildCoinDiscGeometry({ holed = false } = {}) {
  const innerR = holed ? 0.13 : 0.0;
  const pts = [
    new THREE.Vector2(innerR, 0.0),
    new THREE.Vector2(0.415, 0.0),
    new THREE.Vector2(0.418, 0.045),
    new THREE.Vector2(0.412, 0.095),
    new THREE.Vector2(0.365, 0.095),
    new THREE.Vector2(0.352, 0.072),
    new THREE.Vector2(innerR, 0.072),
  ];
  if (holed) {
    pts.push(new THREE.Vector2(innerR, 0.0));
  }
  return computeSeamlessNormals(new THREE.LatheGeometry(pts, 64));
}

function buildStarEmblemGeometry() {
  const shape = new THREE.Shape();
  const outer = 0.18;
  const inner = 0.075;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeVertexNormals();
  return geo;
}

export const COINS_ITEM = {
  id: "coins",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["holed_center", "no_emblem"],
  cellSpacing: { x: 1.06, z: 1.06 },
  contactShadowScale: [1.02, 1.02],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.9,
  revealTiltX: 0.25,
  revealSpin: 0.4,

  createSharedResources(textures) {
    const goldMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8bd4b"), // Minted metallic gold coin
      roughness: 0.22,
      metalness: 0.94,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const geometries = {
      solidCoin: buildCoinDiscGeometry({ holed: false }),
      holedCoin: buildCoinDiscGeometry({ holed: true }),
      star: buildStarEmblemGeometry(),
      notch: new THREE.BoxGeometry(0.018, 0.088, 0.016),
    };

    return {
      materials: [goldMaterial],
      goldMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        goldMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, goldMaterial } = resources;
    const group = new THREE.Group();

    const isHoled = isOdd && diffType === "holed_center";
    const hideEmblem = isHoled || (isOdd && diffType === "no_emblem");

    const coin = new THREE.Mesh(isHoled ? geometries.holedCoin : geometries.solidCoin, goldMaterial);
    group.add(coin);

    if (!hideEmblem) {
      const star = new THREE.Mesh(geometries.star, goldMaterial);
      star.position.y = 0.07;
      group.add(star);
    }

    // Milled edge notches
    const notchCount = 36;
    for (let i = 0; i < notchCount; i++) {
      const a = (i / notchCount) * Math.PI * 2;
      const n = new THREE.Mesh(geometries.notch, goldMaterial);
      n.position.set(Math.cos(a) * 0.415, 0.047, Math.sin(a) * 0.415);
      n.rotation.y = -a;
      group.add(n);
    }

    return enableShadows(group);
  },
};
