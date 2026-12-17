import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const DUMBBELLS_ITEM = {
  id: "dumbbells",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["small_end", "missing_plate"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.68, 1.56],
  contactShadowRotationY: 0.52,
  contactShadowOpacity: 0.62,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e1e6ed"),
      roughness: 0.16,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#22262f"),
      roughness: 0.62,
      metalness: 0.08,
      roughnessMap: textures.microRoughness,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ef4444"),
      roughness: 0.38,
    });

    const geometries = {
      bar: new THREE.CylinderGeometry(0.056, 0.056, 0.98, 24),
      grip: new THREE.CylinderGeometry(0.068, 0.068, 0.44, 24),
      plateBig: new THREE.CylinderGeometry(0.24, 0.24, 0.095, 6),
      plateSmall: new THREE.CylinderGeometry(0.155, 0.155, 0.095, 6),
      trimRing: new THREE.TorusGeometry(0.18, 0.014, 8, 24),
    };

    return makeResourceBundle({
      materials: [chromeMat, rubberMat, ringMat],
      geometries,
      extra: { chromeMat, rubberMat, ringMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, chromeMat, rubberMat, ringMat } = resources;
    const group = new THREE.Group();

    const smallEnd = isOdd && diffType === "small_end";
    const missingPlate = isOdd && diffType === "missing_plate";

    const bar = new THREE.Mesh(geometries.bar, chromeMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.y = 0.22;
    group.add(bar);

    const grip = new THREE.Mesh(geometries.grip, rubberMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.y = 0.22;
    group.add(grip);

    // Back end (-Z): always 2 big plates
    for (const pz of [-0.28, -0.39]) {
      const p = new THREE.Mesh(geometries.plateBig, rubberMat);
      p.rotation.x = Math.PI / 2;
      p.position.set(0, 0.22, pz);
      group.add(p);
    }

    // Front end (+Z): 2 big plates unless diff
    const frontGeo = smallEnd ? geometries.plateSmall : geometries.plateBig;
    const p1 = new THREE.Mesh(frontGeo, rubberMat);
    p1.rotation.x = Math.PI / 2;
    p1.position.set(0, 0.22, 0.28);
    group.add(p1);

    if (!missingPlate) {
      const p2 = new THREE.Mesh(frontGeo, rubberMat);
      p2.rotation.x = Math.PI / 2;
      p2.position.set(0, 0.22, 0.39);
      group.add(p2);
    }

    const rBack = new THREE.Mesh(geometries.trimRing, ringMat);
    rBack.position.set(0, 0.22, -0.44);
    group.add(rBack);

    if (!smallEnd) {
      const rFront = new THREE.Mesh(geometries.trimRing, ringMat);
      rFront.position.set(0, 0.22, missingPlate ? 0.33 : 0.44);
      group.add(rFront);
    }

    group.rotation.y = -0.52;
    return enableShadows(group);
  },
};
