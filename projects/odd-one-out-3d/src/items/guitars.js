import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildGuitarBodyGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.34);
  s.bezierCurveTo(0.24, -0.34, 0.29, -0.14, 0.21, -0.02);
  s.bezierCurveTo(0.14, 0.06, 0.13, 0.12, 0.18, 0.2);
  s.bezierCurveTo(0.22, 0.28, 0.17, 0.36, 0, 0.36);
  s.bezierCurveTo(-0.17, 0.36, -0.22, 0.28, -0.18, 0.2);
  s.bezierCurveTo(-0.13, 0.12, -0.14, 0.06, -0.21, -0.02);
  s.bezierCurveTo(-0.29, -0.14, -0.24, -0.34, 0, -0.34);
  s.closePath();

  return createFlatExtrudeGeometry(s, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 20,
  });
}

export const GUITARS_ITEM = {
  id: "guitars",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_strings", "no_bridge"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.76, 1.72],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 1.04,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const spruceMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d98b3c"),
      roughness: 0.22,
      metalness: 0.03,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#3b2114"),
      roughness: 0.48,
      metalness: 0.04,
    });
    const holeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#140d09"),
      roughness: 0.85,
    });
    const stringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8edf3"),
      roughness: 0.16,
      metalness: 0.96,
      envMapIntensity: 1.5,
    });

    const geometries = {
      body: buildGuitarBodyGeo(),
      soundhole: new THREE.CylinderGeometry(0.088, 0.088, 0.02, 28),
      rosette: new THREE.TorusGeometry(0.095, 0.01, 8, 28),
      neck: new THREE.BoxGeometry(0.085, 0.045, 0.44),
      fretboard: new THREE.BoxGeometry(0.082, 0.02, 0.56),
      headstock: new THREE.BoxGeometry(0.125, 0.038, 0.16),
      bridge: new THREE.BoxGeometry(0.19, 0.025, 0.055),
      string: new THREE.CylinderGeometry(0.0045, 0.0045, 0.82, 6),
    };

    return makeResourceBundle({
      materials: [spruceMat, darkWoodMat, holeMat, stringMat],
      geometries,
      extra: { spruceMat, darkWoodMat, holeMat, stringMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, spruceMat, darkWoodMat, holeMat, stringMat } = resources;
    const group = new THREE.Group();

    const noStrings = isOdd && diffType === "no_strings";
    const noBridge = isOdd && diffType === "no_bridge";

    const body = new THREE.Mesh(geometries.body, spruceMat);
    body.position.z = 0.2;
    group.add(body);

    const hole = new THREE.Mesh(geometries.soundhole, holeMat);
    hole.position.set(0, 0.155, 0.12);
    group.add(hole);

    const rosette = new THREE.Mesh(geometries.rosette, darkWoodMat);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(0, 0.163, 0.12);
    group.add(rosette);

    const neck = new THREE.Mesh(geometries.neck, darkWoodMat);
    neck.position.set(0, 0.125, -0.26);
    group.add(neck);

    const fretboard = new THREE.Mesh(geometries.fretboard, darkWoodMat);
    fretboard.position.set(0, 0.16, -0.2);
    group.add(fretboard);

    const head = new THREE.Mesh(geometries.headstock, darkWoodMat);
    head.position.set(0, 0.13, -0.54);
    group.add(head);

    if (!noBridge) {
      const bridge = new THREE.Mesh(geometries.bridge, darkWoodMat);
      bridge.position.set(0, 0.172, 0.34);
      group.add(bridge);
    }

    if (!noStrings) {
      for (let i = 0; i < 6; i++) {
        const sx = -0.03 + i * 0.012;
        const st = new THREE.Mesh(geometries.string, stringMat);
        st.rotation.x = Math.PI / 2;
        st.position.set(sx, 0.184, -0.08);
        group.add(st);
      }
    }

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
