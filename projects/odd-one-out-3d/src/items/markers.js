import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const MARKERS_ITEM = {
  id: "markers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["uncapped", "no_clip"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.42, 1.65],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.52,
  revealLift: 1.1,
  revealTiltX: 0.16,
  revealSpin: 0.22,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f3f1ec"),
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1c64d8"),
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1e232b"),
      roughness: 0.45,
      metalness: 0.1,
    });

    const geometries = {
      barrel: new THREE.CylinderGeometry(0.115, 0.108, 0.72, 32),
      endPlug: new THREE.CylinderGeometry(0.108, 0.102, 0.08, 32),
      collar: new THREE.CylinderGeometry(0.112, 0.085, 0.11, 32),
      nibBase: new THREE.CylinderGeometry(0.055, 0.048, 0.08, 24),
      nibTip: new THREE.CylinderGeometry(0.044, 0.018, 0.11, 20),
      capBody: new THREE.CylinderGeometry(0.125, 0.116, 0.34, 32),
      capTop: new THREE.CylinderGeometry(0.116, 0.108, 0.04, 32),
      clip: new THREE.BoxGeometry(0.036, 0.26, 0.035),
      stripe: new THREE.CylinderGeometry(0.117, 0.117, 0.12, 32),
    };

    return makeResourceBundle({
      materials: [bodyMat, accentMat, darkMat],
      geometries,
      extra: { bodyMat, accentMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, accentMat, darkMat } = resources;
    const outer = new THREE.Group();
    const marker = new THREE.Group();

    const barrel = new THREE.Mesh(geometries.barrel, bodyMat);
    barrel.position.y = 0.06;
    marker.add(barrel);

    const stripe = new THREE.Mesh(geometries.stripe, accentMat);
    stripe.position.y = 0.12;
    marker.add(stripe);

    const endPlug = new THREE.Mesh(geometries.endPlug, accentMat);
    endPlug.position.y = 0.45;
    marker.add(endPlug);

    const uncapped = isOdd && diffType === "uncapped";
    const noClip = isOdd && diffType === "no_clip";

    if (uncapped) {
      const collar = new THREE.Mesh(geometries.collar, darkMat);
      collar.position.y = -0.35;
      marker.add(collar);

      const nibBase = new THREE.Mesh(geometries.nibBase, bodyMat);
      nibBase.position.y = -0.44;
      marker.add(nibBase);

      const nibTip = new THREE.Mesh(geometries.nibTip, accentMat);
      nibTip.position.y = -0.525;
      marker.add(nibTip);
    } else {
      const cap = new THREE.Mesh(geometries.capBody, accentMat);
      cap.position.y = -0.44;
      marker.add(cap);

      const capTop = new THREE.Mesh(geometries.capTop, accentMat);
      capTop.position.y = -0.62;
      marker.add(capTop);

      if (!noClip) {
        const clip = new THREE.Mesh(geometries.clip, accentMat);
        clip.position.set(0, -0.44, -0.135);
        marker.add(clip);
      }
    }

    marker.rotation.x = Math.PI / 2;
    marker.rotation.z = -0.54;
    marker.rotation.y = 0.18;
    marker.position.y = 0.125;
    outer.add(marker);
    return enableShadows(outer);
  },
};
