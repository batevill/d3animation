import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const FLASHLIGHTS_ITEM = {
  id: "flashlights",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["light_on", "no_button"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.54, 1.72],
  contactShadowRotationY: 0.52,
  contactShadowOpacity: 0.58,
  revealLift: 1.06,
  revealTiltX: 0.16,
  revealSpin: 0.24,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#8a95a5"),
      roughness: 0.24,
      metalness: 0.88,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#22262f"),
      roughness: 0.38,
      metalness: 0.65,
    });
    const offLensMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#93c5fd"),
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
    });
    const onLensMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fef9c3"),
      emissive: new THREE.Color("#facc15"),
      emissiveIntensity: 2.2,
      roughness: 0.1,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fde047"),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const btnMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ef4444"),
      roughness: 0.35,
    });

    const bodyGeo = createLatheGeometry(
      [
        [0.0, -0.58],
        [0.125, -0.58],
        [0.125, 0.18],
        [0.19, 0.3],
        [0.19, 0.48],
        [0.155, 0.48],
        [0.155, 0.42],
        [0.0, 0.42],
      ],
      36
    );

    const geometries = {
      body: bodyGeo,
      gripRing: new THREE.TorusGeometry(0.128, 0.01, 8, 28),
      lens: new THREE.CylinderGeometry(0.155, 0.155, 0.04, 28),
      button: new THREE.CylinderGeometry(0.042, 0.048, 0.045, 18),
      beamCone: new THREE.CylinderGeometry(0.32, 0.15, 0.56, 28, 1, true),
    };

    return makeResourceBundle({
      materials: [bodyMat, chromeMat, offLensMat, onLensMat, beamMat, btnMat],
      geometries,
      extra: { bodyMat, chromeMat, offLensMat, onLensMat, beamMat, btnMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, chromeMat, offLensMat, onLensMat, beamMat, btnMat } = resources;
    const outer = new THREE.Group();
    const torch = new THREE.Group();

    const lightOn = isOdd && diffType === "light_on";
    const noBtn = isOdd && diffType === "no_button";

    const body = new THREE.Mesh(geometries.body, bodyMat);
    torch.add(body);

    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(geometries.gripRing, chromeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.36 + i * 0.12;
      torch.add(ring);
    }

    if (!noBtn) {
      const btn = new THREE.Mesh(geometries.button, btnMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, 0.11, -0.135);
      torch.add(btn);
    }

    const lens = new THREE.Mesh(geometries.lens, lightOn ? onLensMat : offLensMat);
    lens.position.y = 0.44;
    torch.add(lens);

    if (lightOn) {
      const beam = new THREE.Mesh(geometries.beamCone, beamMat);
      beam.position.y = 0.74;
      torch.add(beam);
    }

    torch.rotation.x = Math.PI / 2;
    torch.rotation.z = -0.52;
    torch.position.y = 0.19;
    outer.add(torch);
    return enableShadows(outer);
  },
};
