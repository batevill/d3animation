import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const PAINTBRUSHES_ITEM = {
  id: "paintbrushes",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_bristles", "no_ferrule"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.36, 1.76],
  contactShadowRotationY: 0.56,
  contactShadowOpacity: 0.48,
  revealLift: 1.08,
  revealTiltX: 0.16,
  revealSpin: 0.24,

  createSharedResources(textures) {
    const woodMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#25578d"),
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const ferruleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e1e6ec"),
      roughness: 0.18,
      metalness: 0.95,
      envMapIntensity: 1.45,
    });
    const bristleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b3783b"),
      roughness: 0.8,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const tipPaintMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d92b3a"),
      roughness: 0.25,
      clearcoat: 0.7,
    });

    const handleGeo = createLatheGeometry(
      [
        [0.0, -0.32],
        [0.068, -0.32],
        [0.088, -0.1],
        [0.064, 0.22],
        [0.036, 0.58],
        [0.018, 0.76],
        [0.0, 0.78],
      ],
      32
    );

    const bristleGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.072, 0.0],
        [0.084, 0.08],
        [0.056, 0.22],
        [0.016, 0.34],
        [0.0, 0.36],
      ],
      32
    );

    const geometries = {
      handle: handleGeo,
      ferrule: new THREE.CylinderGeometry(0.076, 0.07, 0.22, 28),
      crimp: new THREE.TorusGeometry(0.075, 0.007, 8, 28),
      bristle: bristleGeo,
      tipDot: new THREE.ConeGeometry(0.034, 0.12, 20),
    };

    return makeResourceBundle({
      materials: [woodMat, ferruleMat, bristleMat, tipPaintMat],
      geometries,
      extra: { woodMat, ferruleMat, bristleMat, tipPaintMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, woodMat, ferruleMat, bristleMat, tipPaintMat } = resources;
    const outer = new THREE.Group();
    const brush = new THREE.Group();

    const handle = new THREE.Mesh(geometries.handle, woodMat);
    brush.add(handle);

    if (!(isOdd && diffType === "no_ferrule")) {
      const ferrule = new THREE.Mesh(geometries.ferrule, ferruleMat);
      ferrule.position.y = -0.43;
      brush.add(ferrule);

      for (const cy of [-0.36, -0.49]) {
        const crimp = new THREE.Mesh(geometries.crimp, ferruleMat);
        crimp.rotation.x = Math.PI / 2;
        crimp.position.y = cy;
        brush.add(crimp);
      }
    }

    if (!(isOdd && diffType === "no_bristles")) {
      const bristle = new THREE.Mesh(geometries.bristle, bristleMat);
      bristle.rotation.x = Math.PI;
      bristle.position.y = -0.53;
      brush.add(bristle);

      const tip = new THREE.Mesh(geometries.tipDot, tipPaintMat);
      tip.rotation.x = Math.PI;
      tip.position.y = -0.84;
      brush.add(tip);
    }

    brush.rotation.x = Math.PI / 2;
    brush.rotation.z = -0.56;
    brush.position.y = 0.09;
    outer.add(brush);
    return enableShadows(outer);
  },
};
