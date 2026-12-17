import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const MICROPHONES_ITEM = {
  id: "microphones",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["flat_grille", "no_switch"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.56, 1.72],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.56,
  revealLift: 1.08,
  revealTiltX: 0.16,
  revealSpin: 0.24,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f242d"),
      roughness: 0.34,
      metalness: 0.2,
      clearcoat: 0.5,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.15,
    });
    const meshMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd6de"),
      roughness: 0.24,
      metalness: 0.92,
      envMapIntensity: 1.45,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfae44"),
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.5,
    });
    const switchMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9483b"),
      roughness: 0.35,
    });

    const handleGeo = createLatheGeometry(
      [
        [0.0, -0.66],
        [0.088, -0.66],
        [0.128, 0.24],
        [0.145, 0.32],
        [0.0, 0.32],
      ],
      36
    );

    const geometries = {
      handle: handleGeo,
      ballHead: new THREE.SphereGeometry(0.195, 32, 24),
      ballRing: new THREE.TorusGeometry(0.196, 0.015, 10, 32),
      flatHead: new THREE.CylinderGeometry(0.175, 0.155, 0.34, 32),
      collar: new THREE.CylinderGeometry(0.15, 0.14, 0.07, 32),
      switchSlide: new THREE.BoxGeometry(0.055, 0.14, 0.04),
    };

    return makeResourceBundle({
      materials: [bodyMat, meshMat, goldMat, switchMat],
      geometries,
      extra: { bodyMat, meshMat, goldMat, switchMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, meshMat, goldMat, switchMat } = resources;
    const outer = new THREE.Group();
    const mic = new THREE.Group();

    const handle = new THREE.Mesh(geometries.handle, bodyMat);
    mic.add(handle);

    const collar = new THREE.Mesh(geometries.collar, goldMat);
    collar.position.y = 0.33;
    mic.add(collar);

    const flatGrille = isOdd && diffType === "flat_grille";
    if (flatGrille) {
      const flat = new THREE.Mesh(geometries.flatHead, goldMat);
      flat.position.y = 0.52;
      mic.add(flat);
    } else {
      const ball = new THREE.Mesh(geometries.ballHead, meshMat);
      ball.position.y = 0.51;
      mic.add(ball);

      const band = new THREE.Mesh(geometries.ballRing, goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.51;
      mic.add(band);
    }

    if (!(isOdd && diffType === "no_switch")) {
      const sw = new THREE.Mesh(geometries.switchSlide, switchMat);
      sw.position.set(0, 0.08, -0.128);
      mic.add(sw);
    }

    mic.rotation.x = Math.PI / 2;
    mic.rotation.z = -0.54;
    mic.position.y = 0.195;
    outer.add(mic);
    return enableShadows(outer);
  },
};
