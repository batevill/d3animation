import * as THREE from "three";
import { createLatheGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const LIGHTBULBS_ITEM = {
  id: "lightbulbs",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_filament", "lit_bulb"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.76, 1.44],
  contactShadowRotationY: 0.48,
  contactShadowOpacity: 0.54,
  revealLift: 1.02,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9a944"),
      roughness: 0.24,
      metalness: 0.92,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181b20"),
      roughness: 0.55,
      metalness: 0.2,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#eef7fc"),
      roughness: 0.06,
      metalness: 0.02,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    });
    const litGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#ffe57f"),
      emissive: new THREE.Color("#ffbe24"),
      emissiveIntensity: 1.15,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
    });
    const wireMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c8d0da"),
      roughness: 0.25,
      metalness: 0.9,
    });
    const glowWireMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fff3a6"),
      emissive: new THREE.Color("#ffaa00"),
      emissiveIntensity: 1.8,
    });

    const bulbGeo = createLatheGeometry(
      [
        [0.145, -0.15],
        [0.165, -0.02],
        [0.29, 0.14],
        [0.31, 0.28],
        [0.26, 0.43],
        [0.15, 0.52],
        [0.0, 0.545],
      ],
      44
    );

    const screwGeo = createLatheGeometry(
      [
        [0.0, -0.45],
        [0.08, -0.45],
        [0.13, -0.39],
        [0.145, -0.35],
        [0.135, -0.32],
        [0.15, -0.29],
        [0.135, -0.26],
        [0.15, -0.23],
        [0.135, -0.2],
        [0.15, -0.17],
        [0.145, -0.14],
        [0.0, -0.14],
      ],
      36
    );

    const filamentGeo = createTubeGeometry(
      [
        [-0.055, -0.05, 0],
        [-0.075, 0.22, 0],
        [-0.04, 0.28, 0],
        [0.0, 0.24, 0],
        [0.04, 0.28, 0],
        [0.075, 0.22, 0],
        [0.055, -0.05, 0],
      ],
      0.013,
      28,
      8
    );

    const geometries = {
      bulb: bulbGeo,
      screw: screwGeo,
      tip: new THREE.CylinderGeometry(0.065, 0.045, 0.04, 20),
      stem: new THREE.CylinderGeometry(0.032, 0.048, 0.18, 16),
      filament: filamentGeo,
      coreGlow: new THREE.SphereGeometry(0.11, 20, 16),
    };

    return makeResourceBundle({
      materials: [brassMat, darkMat, glassMat, litGlassMat, wireMat, glowWireMat],
      geometries,
      extra: { brassMat, darkMat, glassMat, litGlassMat, wireMat, glowWireMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, brassMat, darkMat, glassMat, litGlassMat, wireMat, glowWireMat } = resources;
    const outer = new THREE.Group();
    const bulb = new THREE.Group();

    const lit = isOdd && diffType === "lit_bulb";
    const noFilament = isOdd && diffType === "no_filament";

    const screw = new THREE.Mesh(geometries.screw, brassMat);
    bulb.add(screw);

    const tip = new THREE.Mesh(geometries.tip, darkMat);
    tip.position.y = -0.465;
    bulb.add(tip);

    const stem = new THREE.Mesh(geometries.stem, glassMat);
    stem.position.y = -0.06;
    bulb.add(stem);

    if (!noFilament) {
      const filament = new THREE.Mesh(geometries.filament, lit ? glowWireMat : wireMat);
      bulb.add(filament);
    }

    if (lit) {
      const core = new THREE.Mesh(geometries.coreGlow, glowWireMat);
      core.position.y = 0.24;
      bulb.add(core);
    }

    const glass = new THREE.Mesh(geometries.bulb, lit ? litGlassMat : glassMat);
    bulb.add(glass);

    bulb.rotation.x = Math.PI / 2;
    bulb.rotation.z = -0.48;
    bulb.position.y = 0.31;
    outer.add(bulb);
    return enableShadows(outer);
  },
};
