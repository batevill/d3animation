import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const BASKETBALLS_ITEM = {
  id: "basketballs",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_lines", "missing_equator"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.04, 1.04],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.94,
  revealTiltX: 0.25,
  revealSpin: 0.36,

  createSharedResources(textures) {
    const leatherMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d96524"),
      roughness: 0.72,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
      bumpMap: textures.microRoughness,
      bumpScale: 0.015,
      envMapIntensity: 0.7,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#16181e"),
      roughness: 0.78,
    });

    const geometries = {
      ball: new THREE.SphereGeometry(0.41, 44, 32),
      seamRing: new THREE.TorusGeometry(0.405, 0.012, 10, 48),
      sideCurve: new THREE.TorusGeometry(0.32, 0.012, 10, 40),
    };

    return makeResourceBundle({
      materials: [leatherMat, seamMat],
      geometries,
      extra: { leatherMat, seamMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, leatherMat, seamMat } = resources;
    const group = new THREE.Group();

    const noLines = isOdd && diffType === "no_lines";
    const noEquator = isOdd && diffType === "missing_equator";

    const ball = new THREE.Mesh(geometries.ball, leatherMat);
    ball.position.y = 0.41;
    group.add(ball);

    if (!noLines) {
      const seams = new THREE.Group();
      seams.position.y = 0.41;

      if (!noEquator) {
        const eq = new THREE.Mesh(geometries.seamRing, seamMat);
        seams.add(eq);
      }

      const mer1 = new THREE.Mesh(geometries.seamRing, seamMat);
      mer1.rotation.y = Math.PI / 2;
      seams.add(mer1);

      for (const sx of [-0.25, 0.25]) {
        const rib = new THREE.Mesh(geometries.sideCurve, seamMat);
        rib.rotation.y = Math.PI / 2;
        rib.position.x = sx;
        seams.add(rib);
      }

      seams.rotation.x = 0.38;
      seams.rotation.y = -0.35;
      group.add(seams);
    }

    return enableShadows(group);
  },
};
