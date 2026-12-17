import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

export const MAGNIFIERS_ITEM = {
  id: "magnifiers",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_lens", "short_handle"],
  cellSpacing: { x: 1.24, z: 1.36 },
  contactShadowScale: [0.88, 1.56],
  contactShadowRotationY: 0.48,
  contactShadowOpacity: 0.54,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde3ea"),
      roughness: 0.16,
      metalness: 0.95,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });
    const handleMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1d2129"),
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#bde8f5"),
      roughness: 0.05,
      metalness: 0.02,
      transparent: true,
      opacity: 0.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.6,
    });

    const geometries = {
      rim: new THREE.TorusGeometry(0.32, 0.042, 16, 48),
      lens: new THREE.CylinderGeometry(0.3, 0.3, 0.03, 40),
      ferrule: new THREE.CylinderGeometry(0.048, 0.044, 0.09, 20),
      handleLong: new THREE.CapsuleGeometry(0.056, 0.44, 6, 16),
      handleShort: new THREE.CapsuleGeometry(0.056, 0.14, 6, 16),
      endCap: new THREE.SphereGeometry(0.058, 16, 12),
    };

    return makeResourceBundle({
      materials: [chromeMat, handleMat, glassMat],
      geometries,
      extra: { chromeMat, handleMat, glassMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, chromeMat, handleMat, glassMat } = resources;
    const outer = new THREE.Group();
    const mag = new THREE.Group();

    const rim = new THREE.Mesh(geometries.rim, chromeMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.045, -0.22);
    mag.add(rim);

    if (!(isOdd && diffType === "no_lens")) {
      const lens = new THREE.Mesh(geometries.lens, glassMat);
      lens.position.set(0, 0.045, -0.22);
      mag.add(lens);
    }

    const ferrule = new THREE.Mesh(geometries.ferrule, chromeMat);
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.set(0, 0.045, 0.13);
    mag.add(ferrule);

    const isShort = isOdd && diffType === "short_handle";
    const handle = new THREE.Mesh(isShort ? geometries.handleShort : geometries.handleLong, handleMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.056, isShort ? 0.28 : 0.42);
    mag.add(handle);

    const cap = new THREE.Mesh(geometries.endCap, chromeMat);
    cap.position.set(0, 0.056, isShort ? 0.39 : 0.68);
    mag.add(cap);

    mag.rotation.y = -0.48;
    outer.add(mag);
    return enableShadows(outer);
  },
};
