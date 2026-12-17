import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const PENCILS_ITEM = {
  id: "pencils",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_eraser", "broken_tip"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.34, 1.72],
  contactShadowRotationY: 0.56,
  contactShadowOpacity: 0.48,
  revealLift: 1.15,
  revealTiltX: 0.16,
  revealSpin: 0.22,

  createSharedResources(textures) {
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f0b81e"),
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dbb07c"),
      roughness: 0.72,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
    });
    const graphiteMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f2229"),
      roughness: 0.36,
      metalness: 0.45,
    });
    const ferruleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9dde2"),
      roughness: 0.2,
      metalness: 0.92,
      envMapIntensity: 1.4,
    });
    const eraserMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8758a"),
      roughness: 0.78,
      metalness: 0.02,
    });

    const geometries = {
      shaft: new THREE.CylinderGeometry(0.088, 0.088, 0.92, 6),
      woodCone: new THREE.CylinderGeometry(0.084, 0.024, 0.22, 24),
      brokenCone: new THREE.CylinderGeometry(0.084, 0.042, 0.14, 24),
      tip: new THREE.CylinderGeometry(0.024, 0.004, 0.075, 16),
      ferrule: new THREE.CylinderGeometry(0.09, 0.09, 0.11, 24),
      crimp: new THREE.TorusGeometry(0.09, 0.0065, 8, 24),
      eraser: new THREE.CylinderGeometry(0.08, 0.08, 0.11, 24),
      eraserCap: new THREE.SphereGeometry(0.08, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    };

    return makeResourceBundle({
      materials: [paintMat, woodMat, graphiteMat, ferruleMat, eraserMat],
      geometries,
      extra: { paintMat, woodMat, graphiteMat, ferruleMat, eraserMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, paintMat, woodMat, graphiteMat, ferruleMat, eraserMat } = resources;
    const outer = new THREE.Group();
    const pencil = new THREE.Group();

    const shaft = new THREE.Mesh(geometries.shaft, paintMat);
    pencil.add(shaft);

    const isBrokenTip = isOdd && diffType === "broken_tip";
    const cone = new THREE.Mesh(isBrokenTip ? geometries.brokenCone : geometries.woodCone, woodMat);
    cone.position.y = isBrokenTip ? -0.53 : -0.57;
    pencil.add(cone);

    if (!isBrokenTip) {
      const tip = new THREE.Mesh(geometries.tip, graphiteMat);
      tip.position.y = -0.715;
      pencil.add(tip);
    }

    const ferrule = new THREE.Mesh(geometries.ferrule, ferruleMat);
    ferrule.position.y = 0.51;
    pencil.add(ferrule);

    for (const cy of [0.475, 0.545]) {
      const crimp = new THREE.Mesh(geometries.crimp, ferruleMat);
      crimp.rotation.x = Math.PI / 2;
      crimp.position.y = cy;
      pencil.add(crimp);
    }

    if (!(isOdd && diffType === "no_eraser")) {
      const eraser = new THREE.Mesh(geometries.eraser, eraserMat);
      eraser.position.y = 0.61;
      pencil.add(eraser);

      const cap = new THREE.Mesh(geometries.eraserCap, eraserMat);
      cap.position.y = 0.665;
      pencil.add(cap);
    }

    pencil.rotation.x = Math.PI / 2;
    pencil.rotation.z = -0.56;
    pencil.position.y = 0.088;
    outer.add(pencil);
    return enableShadows(outer);
  },
};
