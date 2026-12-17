import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const NOTEBOOKS_ITEM = {
  id: "notebooks",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_spiral", "no_band"],
  cellSpacing: { x: 1.24, z: 1.28 },
  contactShadowScale: [0.95, 1.22],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const coverMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#235d4d"),
      roughness: 0.45,
      metalness: 0.03,
      clearcoat: 0.22,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.85,
    });
    const pagesMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f5efe2"),
      roughness: 0.78,
      metalness: 0.01,
    });
    const wireMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9dde4"),
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.4,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1b1f26"),
      roughness: 0.62,
      metalness: 0.05,
    });

    const geometries = {
      cover: createBeveledBoxGeometry(0.64, 0.145, 0.86, 0.05, 0.016),
      pages: createBeveledBoxGeometry(0.58, 0.1, 0.8, 0.02, 0.01),
      ring: new THREE.TorusGeometry(0.068, 0.014, 10, 20),
      band: createBeveledBoxGeometry(0.058, 0.158, 0.875, 0.01, 0.006),
      hole: new THREE.CylinderGeometry(0.02, 0.02, 0.15, 12),
    };

    return makeResourceBundle({
      materials: [coverMat, pagesMat, wireMat, bandMat],
      geometries,
      extra: { coverMat, pagesMat, wireMat, bandMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, coverMat, pagesMat, wireMat, bandMat } = resources;
    const group = new THREE.Group();

    const pages = new THREE.Mesh(geometries.pages, pagesMat);
    pages.position.set(0.025, 0.022, 0);
    group.add(pages);

    const cover = new THREE.Mesh(geometries.cover, coverMat);
    group.add(cover);

    if (!(isOdd && diffType === "no_spiral")) {
      for (let i = 0; i < 8; i++) {
        const z = -0.33 + i * 0.094;
        const ring = new THREE.Mesh(geometries.ring, wireMat);
        ring.position.set(-0.33, 0.075, z);
        group.add(ring);
      }
    }

    if (!(isOdd && diffType === "no_band")) {
      const band = new THREE.Mesh(geometries.band, bandMat);
      band.position.set(0.21, -0.004, 0);
      group.add(band);
    }

    return enableShadows(group);
  },
};
