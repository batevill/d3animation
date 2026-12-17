import * as THREE from "three";
import { createFlatExtrudeGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildJawGeo(mirror = false) {
  const s = new THREE.Shape();
  const dir = mirror ? -1 : 1;
  s.moveTo(0, -0.05);
  s.lineTo(0.11 * dir, -0.05);
  s.lineTo(0.09 * dir, 0.32);
  s.lineTo(0.02 * dir, 0.36);
  s.lineTo(0.004 * dir, 0.12);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
  });
}

export const PLIERS_ITEM = {
  id: "pliers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_jaws", "missing_grip"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.68, 1.66],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd5dd"),
      roughness: 0.24,
      metalness: 0.94,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const gripMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d92b2b"),
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.4,
    });

    const legGeo = createTubeGeometry(
      [
        [0.05, 0.04, 0.02],
        [0.1, 0.04, 0.26],
        [0.11, 0.04, 0.56],
      ],
      0.044,
      20,
      12
    );
    const bareLegGeo = createTubeGeometry(
      [
        [0.05, 0.04, 0.02],
        [0.1, 0.04, 0.26],
        [0.11, 0.04, 0.56],
      ],
      0.024,
      20,
      10
    );

    const geometries = {
      jawA: buildJawGeo(false),
      jawB: buildJawGeo(true),
      pivot: new THREE.CylinderGeometry(0.11, 0.11, 0.095, 24),
      pin: new THREE.CylinderGeometry(0.036, 0.036, 0.105, 16),
      leg: legGeo,
      bareLeg: bareLegGeo,
    };

    return makeResourceBundle({
      materials: [steelMat, gripMat],
      geometries,
      extra: { steelMat, gripMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat, gripMat } = resources;
    const group = new THREE.Group();

    const openJaws = isOdd && diffType === "open_jaws";
    const missingGrip = isOdd && diffType === "missing_grip";
    const spread = openJaws ? 0.34 : 0.0;

    const pivot = new THREE.Mesh(geometries.pivot, steelMat);
    pivot.position.set(0, 0.048, -0.02);
    group.add(pivot);

    const pin = new THREE.Mesh(geometries.pin, steelMat);
    pin.position.set(0, 0.05, -0.02);
    group.add(pin);

    const sideA = new THREE.Group();
    sideA.rotation.y = spread;
    const jawA = new THREE.Mesh(geometries.jawA, steelMat);
    jawA.position.z = -0.02;
    sideA.add(jawA);
    const legA = new THREE.Mesh(geometries.leg, gripMat);
    sideA.add(legA);
    group.add(sideA);

    const sideB = new THREE.Group();
    sideB.rotation.y = -spread;
    const jawB = new THREE.Mesh(geometries.jawB, steelMat);
    jawB.position.z = -0.02;
    sideB.add(jawB);
    const legB = new THREE.Mesh(missingGrip ? geometries.bareLeg : geometries.leg, missingGrip ? steelMat : gripMat);
    legB.scale.x = -1;
    sideB.add(legB);
    group.add(sideB);

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
