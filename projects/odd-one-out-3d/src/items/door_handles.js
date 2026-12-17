import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const DOOR_HANDLES_ITEM = {
  id: "door_handles",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["reversed_lever", "no_keyhole"],
  cellSpacing: { x: 1.24, z: 1.24 },
  contactShadowScale: [1.14, 1.06],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.96,
  revealTiltX: 0.28,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#deb046"),
      roughness: 0.2,
      metalness: 0.94,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#17191f"),
      roughness: 0.65,
    });

    const geometries = {
      rosePlate: new THREE.CylinderGeometry(0.24, 0.25, 0.06, 36),
      neck: new THREE.CylinderGeometry(0.065, 0.075, 0.16, 24),
      lever: createBeveledBoxGeometry(0.54, 0.075, 0.095, 0.04, 0.016),
      keyPlate: new THREE.CylinderGeometry(0.145, 0.155, 0.045, 32),
      keyDot: new THREE.CylinderGeometry(0.028, 0.028, 0.055, 16),
      keySlot: new THREE.BoxGeometry(0.024, 0.055, 0.085),
    };

    return makeResourceBundle({
      materials: [brassMat, darkMat],
      geometries,
      extra: { brassMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, brassMat, darkMat } = resources;
    const group = new THREE.Group();

    const reversed = isOdd && diffType === "reversed_lever";
    const noKeyhole = isOdd && diffType === "no_keyhole";

    const rose = new THREE.Mesh(geometries.rosePlate, brassMat);
    rose.position.set(0, 0.03, -0.1);
    group.add(rose);

    const neck = new THREE.Mesh(geometries.neck, brassMat);
    neck.position.set(0, 0.13, -0.1);
    group.add(neck);

    const lever = new THREE.Mesh(geometries.lever, brassMat);
    lever.position.set(reversed ? -0.2 : 0.2, 0.175, -0.1);
    group.add(lever);

    if (!noKeyhole) {
      const kPlate = new THREE.Mesh(geometries.keyPlate, brassMat);
      kPlate.position.set(0, 0.022, 0.34);
      group.add(kPlate);

      const dot = new THREE.Mesh(geometries.keyDot, darkMat);
      dot.position.set(0, 0.026, 0.31);
      group.add(dot);

      const slot = new THREE.Mesh(geometries.keySlot, darkMat);
      slot.position.set(0, 0.026, 0.35);
      group.add(slot);
    }

    return enableShadows(group);
  },
};
