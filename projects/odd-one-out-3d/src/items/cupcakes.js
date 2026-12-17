import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const CUPCAKES_ITEM = {
  id: "cupcakes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_cherry", "no_frosting"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.0, 1.0],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const linerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#38bdf8"),
      roughness: 0.65,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const cakeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c98842"),
      roughness: 0.78,
      roughnessMap: textures.microRoughness,
    });
    const frostingMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f472b6"),
      roughness: 0.32,
      clearcoat: 0.48,
      clearcoatRoughness: 0.16,
    });
    const cherryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dc2626"),
      roughness: 0.1,
      clearcoat: 0.98,
      envMapIntensity: 1.4,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#3f6212"),
      roughness: 0.65,
    });

    const cakeDomeGeo = new THREE.SphereGeometry(0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    cakeDomeGeo.scale(1, 0.55, 1);

    const geometries = {
      liner: new THREE.CylinderGeometry(0.33, 0.24, 0.3, 18),
      cakeDome: cakeDomeGeo,
      swirl1: new THREE.TorusGeometry(0.22, 0.075, 14, 32),
      swirl2: new THREE.TorusGeometry(0.145, 0.065, 14, 28),
      swirlTop: new THREE.ConeGeometry(0.115, 0.16, 20),
      cherry: new THREE.SphereGeometry(0.072, 20, 16),
      stem: new THREE.CylinderGeometry(0.01, 0.01, 0.11, 8),
    };

    return makeResourceBundle({
      materials: [linerMat, cakeMat, frostingMat, cherryMat, stemMat],
      geometries,
      extra: { linerMat, cakeMat, frostingMat, cherryMat, stemMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, linerMat, cakeMat, frostingMat, cherryMat, stemMat } = resources;
    const outer = new THREE.Group();
    const cup = new THREE.Group();

    const noCherry = isOdd && diffType === "no_cherry";
    const noFrosting = isOdd && diffType === "no_frosting";

    const liner = new THREE.Mesh(geometries.liner, linerMat);
    liner.position.y = 0.15;
    cup.add(liner);

    const cake = new THREE.Mesh(geometries.cakeDome, cakeMat);
    cake.position.y = 0.29;
    cup.add(cake);

    if (!noFrosting) {
      const s1 = new THREE.Mesh(geometries.swirl1, frostingMat);
      s1.rotation.x = Math.PI / 2;
      s1.position.y = 0.38;
      cup.add(s1);

      const s2 = new THREE.Mesh(geometries.swirl2, frostingMat);
      s2.rotation.x = Math.PI / 2;
      s2.position.y = 0.47;
      cup.add(s2);

      const s3 = new THREE.Mesh(geometries.swirlTop, frostingMat);
      s3.position.y = 0.56;
      cup.add(s3);

      if (!noCherry) {
        const cherry = new THREE.Mesh(geometries.cherry, cherryMat);
        cherry.position.y = 0.65;
        cup.add(cherry);

        const stem = new THREE.Mesh(geometries.stem, stemMat);
        stem.position.set(0.015, 0.72, -0.01);
        stem.rotation.z = -0.35;
        cup.add(stem);
      }
    }

    cup.rotation.x = 0.24;
    cup.position.set(0, 0.04, -0.03);
    outer.add(cup);
    return enableShadows(outer);
  },
};
