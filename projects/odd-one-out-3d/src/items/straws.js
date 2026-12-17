import * as THREE from "three";
import { createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const STRAWS_ITEM = {
  id: "straws",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["straight", "no_stripes"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.68, 1.66],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.44,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f6f5f0"),
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const redMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dc2626"),
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.78,
      envMapIntensity: 1.2,
    });

    const bentPts = [
      [0.0, 0.06, 0.6],
      [0.0, 0.06, 0.08],
      [0.01, 0.06, -0.18],
      [0.12, 0.06, -0.34],
      [0.34, 0.06, -0.45],
    ];
    const straightPts = [
      [0.0, 0.06, 0.6],
      [0.0, 0.06, -0.62],
    ];

    const geometries = {
      bentTube: createTubeGeometry(bentPts, 0.056, 36, 16, false),
      straightTube: createTubeGeometry(straightPts, 0.056, 20, 16, false),
      stripeBand: new THREE.CylinderGeometry(0.059, 0.059, 0.06, 20),
      bellowRing: new THREE.TorusGeometry(0.062, 0.01, 8, 20),
    };

    return makeResourceBundle({
      materials: [whiteMat, redMat],
      geometries,
      extra: { whiteMat, redMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, whiteMat, redMat } = resources;
    const group = new THREE.Group();

    const isStraight = isOdd && diffType === "straight";
    const noStripes = isOdd && diffType === "no_stripes";

    const tube = new THREE.Mesh(isStraight ? geometries.straightTube : geometries.bentTube, whiteMat);
    group.add(tube);

    if (!noStripes) {
      for (const bz of [0.46, 0.26, 0.06]) {
        const stripe = new THREE.Mesh(geometries.stripeBand, redMat);
        stripe.rotation.x = Math.PI / 2;
        stripe.position.set(0, 0.06, bz);
        group.add(stripe);
      }
      if (isStraight) {
        for (const bz of [-0.14, -0.34, -0.52]) {
          const stripe = new THREE.Mesh(geometries.stripeBand, redMat);
          stripe.rotation.x = Math.PI / 2;
          stripe.position.set(0, 0.06, bz);
          group.add(stripe);
        }
      } else {
        const tipStripe = new THREE.Mesh(geometries.stripeBand, redMat);
        tipStripe.rotation.x = Math.PI / 2;
        tipStripe.rotation.z = -0.95;
        tipStripe.position.set(0.24, 0.06, -0.4);
        group.add(tipStripe);
      }
    }

    // Corrugated accordion rings around elbow region
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(geometries.bellowRing, whiteMat);
      if (isStraight) {
        r.position.set(0, 0.06, -0.18 - i * 0.025);
      } else {
        const t = i / 3;
        r.position.set(t * 0.055, 0.06, -0.17 - t * 0.09);
        r.rotation.y = -t * 0.65;
      }
      group.add(r);
    }

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
