import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const ICE_CREAMS_ITEM = {
  id: "ice_creams",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["one_scoop", "no_cherry"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.76, 1.56],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 1.04,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const coneMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d99442"),
      roughness: 0.72,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const scoop1Mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f472b6"),
      roughness: 0.65,
      roughnessMap: textures.microRoughness,
    });
    const scoop2Mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fef3c7"),
      roughness: 0.65,
      roughnessMap: textures.microRoughness,
    });
    const cherryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dc2626"),
      roughness: 0.12,
      clearcoat: 0.95,
    });

    const geometries = {
      cone: new THREE.ConeGeometry(0.24, 0.66, 32),
      waffleRim: new THREE.TorusGeometry(0.23, 0.022, 10, 32),
      scoop: new THREE.SphereGeometry(0.235, 28, 22),
      scoopRuffle: new THREE.TorusGeometry(0.215, 0.038, 10, 28),
      cherry: new THREE.SphereGeometry(0.068, 20, 14),
    };

    return makeResourceBundle({
      materials: [coneMat, scoop1Mat, scoop2Mat, cherryMat],
      geometries,
      extra: { coneMat, scoop1Mat, scoop2Mat, cherryMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, coneMat, scoop1Mat, scoop2Mat, cherryMat } = resources;
    const outer = new THREE.Group();
    const ice = new THREE.Group();

    const oneScoop = isOdd && diffType === "one_scoop";
    const noCherry = isOdd && diffType === "no_cherry";

    const cone = new THREE.Mesh(geometries.cone, coneMat);
    cone.rotation.x = Math.PI;
    cone.position.y = -0.22;
    ice.add(cone);

    const rim = new THREE.Mesh(geometries.waffleRim, coneMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.11;
    ice.add(rim);

    const s1 = new THREE.Mesh(geometries.scoop, scoop1Mat);
    s1.position.y = 0.22;
    ice.add(s1);

    const r1 = new THREE.Mesh(geometries.scoopRuffle, scoop1Mat);
    r1.rotation.x = Math.PI / 2;
    r1.position.y = 0.15;
    ice.add(r1);

    let topY = 0.44;
    if (!oneScoop) {
      const s2 = new THREE.Mesh(geometries.scoop, scoop2Mat);
      s2.scale.setScalar(0.88);
      s2.position.y = 0.49;
      ice.add(s2);

      const r2 = new THREE.Mesh(geometries.scoopRuffle, scoop2Mat);
      r2.rotation.x = Math.PI / 2;
      r2.scale.setScalar(0.86);
      r2.position.y = 0.41;
      ice.add(r2);
      topY = 0.7;
    }

    if (!noCherry) {
      const cherry = new THREE.Mesh(geometries.cherry, cherryMat);
      cherry.position.y = topY;
      ice.add(cherry);
    }

    ice.rotation.x = Math.PI * 0.36;
    ice.rotation.z = -0.42;
    ice.position.set(0, 0.24, 0.08);
    outer.add(ice);
    return enableShadows(outer);
  },
};
