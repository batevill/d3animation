import * as THREE from "three";
import { createFlatExtrudeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildBrimGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0);
  s.quadraticCurveTo(0, -0.05, 0.27, 0);
  s.quadraticCurveTo(0.29, -0.24, 0.17, -0.34);
  s.quadraticCurveTo(0, -0.4, -0.17, -0.34);
  s.quadraticCurveTo(-0.29, -0.24, -0.27, 0);
  s.closePath();
  return createFlatExtrudeGeometry(s, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 16,
  });
}

export const BASEBALL_CAPS_ITEM = {
  id: "baseball_caps",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["backwards", "no_button"],
  cellSpacing: { x: 1.24, z: 1.26 },
  contactShadowScale: [1.05, 1.3],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1e3a6e"),
      roughness: 0.72,
      metalness: 0.03,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.65,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#152a52"),
      roughness: 0.8,
    });
    const buttonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f3f4f6"),
      roughness: 0.35,
      metalness: 0.1,
    });

    const crownGeo = new THREE.SphereGeometry(0.35, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
    crownGeo.scale(0.95, 0.86, 1.05);

    const geometries = {
      crown: crownGeo,
      brim: buildBrimGeo(),
      seam: new THREE.TorusGeometry(0.34, 0.007, 6, 24, Math.PI),
      button: new THREE.CylinderGeometry(0.038, 0.042, 0.028, 20),
    };

    return makeResourceBundle({
      materials: [capMat, seamMat, buttonMat],
      geometries,
      extra: { capMat, seamMat, buttonMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, capMat, seamMat, buttonMat } = resources;
    const group = new THREE.Group();

    const backwards = isOdd && diffType === "backwards";
    const noButton = isOdd && diffType === "no_button";

    const cap = new THREE.Group();
    if (backwards) cap.rotation.y = Math.PI;

    const crown = new THREE.Mesh(geometries.crown, capMat);
    cap.add(crown);

    for (let i = 0; i < 3; i++) {
      const seam = new THREE.Mesh(geometries.seam, seamMat);
      seam.scale.set(0.95, 0.86, 1.05);
      seam.rotation.y = (i / 3) * Math.PI;
      cap.add(seam);
    }

    const brim = new THREE.Mesh(geometries.brim, capMat);
    brim.position.set(0, 0.005, 0.25);
    cap.add(brim);

    if (!noButton) {
      const btn = new THREE.Mesh(geometries.button, buttonMat);
      btn.position.y = 0.305;
      cap.add(btn);
    }

    group.add(cap);
    return enableShadows(group);
  },
};
