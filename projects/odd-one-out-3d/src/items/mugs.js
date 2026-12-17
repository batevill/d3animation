import * as THREE from "three";
import { computeSeamlessNormals, enableShadows } from "./itemUtils.js";

function buildMugBodyGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.35, 0.04),
    new THREE.Vector2(0.365, 0.65),
    new THREE.Vector2(0.352, 0.7),
    new THREE.Vector2(0.325, 0.7),
    new THREE.Vector2(0.312, 0.65),
    new THREE.Vector2(0.295, 0.09),
    new THREE.Vector2(0.0, 0.09),
  ];
  return computeSeamlessNormals(new THREE.LatheGeometry(pts, 56));
}

function buildMugHandleGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.33, 0.56, 0),
    new THREE.Vector3(0.53, 0.54, 0),
    new THREE.Vector3(0.57, 0.36, 0),
    new THREE.Vector3(0.51, 0.18, 0),
    new THREE.Vector3(0.32, 0.16, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, 0.048, 14, false);
  geo.computeVertexNormals();
  return geo;
}

export const MUGS_ITEM = {
  id: "mugs",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_handle", "empty_cup"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.18, 1.08],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.45,

  createSharedResources(textures) {
    const ceramicMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2b6a6c"), // Rich glazed sage-teal ceramic
      roughness: 0.18,
      metalness: 0.03,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });

    const coffeeMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1c0d06"),
      roughness: 0.28,
      metalness: 0.01,
      clearcoat: 0.32,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.32,
    });

    const cremaMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b4834e"),
      roughness: 0.65,
      metalness: 0.02,
    });

    const geometries = {
      body: buildMugBodyGeometry(),
      handle: buildMugHandleGeometry(),
      coffee: new THREE.CylinderGeometry(0.305, 0.305, 0.03, 40),
      cremaRing: new THREE.RingGeometry(0.24, 0.304, 40),
    };

    return {
      materials: [ceramicMaterial, coffeeMaterial, cremaMaterial],
      ceramicMaterial,
      coffeeMaterial,
      cremaMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        ceramicMaterial.dispose();
        coffeeMaterial.dispose();
        cremaMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, ceramicMaterial, coffeeMaterial, cremaMaterial } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, ceramicMaterial);
    group.add(body);

    const skipHandle = isOdd && diffType === "no_handle";
    if (!skipHandle) {
      const handle = new THREE.Mesh(geometries.handle, ceramicMaterial);
      group.add(handle);
    }

    const skipCoffee = isOdd && diffType === "empty_cup";
    if (!skipCoffee) {
      const coffee = new THREE.Mesh(geometries.coffee, coffeeMaterial);
      coffee.position.y = 0.54;
      group.add(coffee);

      const crema = new THREE.Mesh(geometries.cremaRing, cremaMaterial);
      crema.rotation.x = -Math.PI / 2;
      crema.position.y = 0.556;
      group.add(crema);
    }

    group.rotation.y = -0.35;
    return enableShadows(group);
  },
};
