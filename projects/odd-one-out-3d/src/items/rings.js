import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const RINGS_ITEM = {
  id: "rings",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["no_gem", "split_band"],
  cellSpacing: { x: 1.06, z: 1.08 },
  contactShadowScale: [0.85, 0.85],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.38,

  createSharedResources(textures) {
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ecc24d"),
      roughness: 0.14,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.55,
    });
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#7dd3fc"),
      roughness: 0.04,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.8,
    });

    const geometries = {
      fullBand: new THREE.TorusGeometry(0.28, 0.055, 18, 48),
      splitBand: new THREE.TorusGeometry(0.28, 0.055, 18, 42, Math.PI * 1.65),
      setting: new THREE.CylinderGeometry(0.11, 0.075, 0.1, 8),
      gemCrown: new THREE.CylinderGeometry(0.085, 0.135, 0.055, 8),
      gemPavilion: new THREE.ConeGeometry(0.135, 0.07, 8),
      prong: new THREE.CylinderGeometry(0.015, 0.015, 0.11, 8),
    };

    return makeResourceBundle({
      materials: [goldMat, gemMat],
      geometries,
      extra: { goldMat, gemMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, goldMat, gemMat } = resources;
    const outer = new THREE.Group();
    const ring = new THREE.Group();

    const split = isOdd && diffType === "split_band";
    const noGem = isOdd && diffType === "no_gem";

    const band = new THREE.Mesh(split ? geometries.splitBand : geometries.fullBand, goldMat);
    if (split) band.rotation.z = -0.3;
    ring.add(band);

    if (!noGem) {
      const setting = new THREE.Mesh(geometries.setting, goldMat);
      setting.position.y = 0.33;
      ring.add(setting);

      const crown = new THREE.Mesh(geometries.gemCrown, gemMat);
      crown.position.y = 0.41;
      ring.add(crown);

      const pav = new THREE.Mesh(geometries.gemPavilion, gemMat);
      pav.rotation.x = Math.PI;
      pav.position.y = 0.35;
      ring.add(pav);

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const prong = new THREE.Mesh(geometries.prong, goldMat);
        prong.position.set(Math.cos(a) * 0.115, 0.37, Math.sin(a) * 0.115);
        ring.add(prong);
      }
    }

    // Tilt ring nicely toward camera so both band circle and sparkling stone are unobstructed
    ring.rotation.x = -0.82;
    ring.rotation.y = 0.25;
    ring.position.set(0, 0.26, 0.06);
    outer.add(ring);
    return enableShadows(outer);
  },
};
