import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows } from "./itemUtils.js";

export const WATCHES_ITEM = {
  id: "watches",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["wrong_time", "missing_hand"],
  cellSpacing: { x: 1.2, z: 1.38 },
  contactShadowScale: [0.95, 1.48],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.58,
  revealLift: 0.94,
  revealTiltX: 0.22,
  revealSpin: 0.25,

  createSharedResources(textures) {
    const steelMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce2e8"),
      roughness: 0.18,
      metalness: 0.95,
      envMapIntensity: 1.45,
    });

    const dialMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f4f1ea"),
      roughness: 0.45,
      metalness: 0.05,
    });

    const strapMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2a221d"), // Espresso leather watch strap
      roughness: 0.65,
      metalness: 0.05,
      roughnessMap: textures.microRoughness,
    });

    const darkHandMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181b22"),
      roughness: 0.25,
      metalness: 0.75,
    });

    const geometries = {
      caseCylinder: new THREE.CylinderGeometry(0.36, 0.37, 0.14, 44),
      bezel: new THREE.TorusGeometry(0.335, 0.032, 14, 44),
      dial: new THREE.CylinderGeometry(0.315, 0.315, 0.02, 40),
      crown: new THREE.CylinderGeometry(0.038, 0.038, 0.06, 16),
      strapTop: createBeveledBoxGeometry(0.3, 0.065, 0.36, 0.04, 0.014),
      strapBot: createBeveledBoxGeometry(0.3, 0.065, 0.36, 0.04, 0.014),
      hourTick: new THREE.BoxGeometry(0.018, 0.014, 0.055),
      hourHand: new THREE.BoxGeometry(0.03, 0.016, 0.18),
      minHand: new THREE.BoxGeometry(0.022, 0.016, 0.25),
      centerPin: new THREE.CylinderGeometry(0.024, 0.024, 0.026, 16),
    };

    return {
      materials: [steelMaterial, dialMaterial, strapMaterial, darkHandMaterial],
      steelMaterial,
      dialMaterial,
      strapMaterial,
      darkHandMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        steelMaterial.dispose();
        dialMaterial.dispose();
        strapMaterial.dispose();
        darkHandMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMaterial, dialMaterial, strapMaterial, darkHandMaterial } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.caseCylinder, steelMaterial);
    body.position.y = 0.07;
    group.add(body);

    const bezel = new THREE.Mesh(geometries.bezel, steelMaterial);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = 0.14;
    group.add(bezel);

    const dial = new THREE.Mesh(geometries.dial, dialMaterial);
    dial.position.y = 0.136;
    group.add(dial);

    const crown = new THREE.Mesh(geometries.crown, steelMaterial);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.385, 0.07, 0);
    group.add(crown);

    const strapTop = new THREE.Mesh(geometries.strapTop, strapMaterial);
    strapTop.position.set(0, 0.015, -0.47);
    group.add(strapTop);

    const strapBot = new THREE.Mesh(geometries.strapBot, strapMaterial);
    strapBot.position.set(0, 0.015, 0.47);
    group.add(strapBot);

    // 12 hour markers
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(geometries.hourTick, darkHandMaterial);
      tick.position.set(Math.sin(a) * 0.255, 0.15, -Math.cos(a) * 0.255);
      tick.rotation.y = -a;
      group.add(tick);
    }

    // Classic 10:10 vs 4:25 (for wrong_time)
    const wrongTime = isOdd && diffType === "wrong_time";
    const missingHand = isOdd && diffType === "missing_hand";

    const hourAngle = wrongTime ? 2.25 : -0.95; // ~4 o'clock vs ~10 o'clock
    const minAngle = wrongTime ? 2.8 : 1.05; // ~26 min vs ~10 min

    const hourPivot = new THREE.Group();
    hourPivot.position.y = 0.158;
    hourPivot.rotation.y = -hourAngle;
    const hourHand = new THREE.Mesh(geometries.hourHand, darkHandMaterial);
    hourHand.position.z = -0.075;
    hourPivot.add(hourHand);
    group.add(hourPivot);

    if (!missingHand) {
      const minPivot = new THREE.Group();
      minPivot.position.y = 0.165;
      minPivot.rotation.y = -minAngle;
      const minHand = new THREE.Mesh(geometries.minHand, darkHandMaterial);
      minHand.position.z = -0.105;
      minPivot.add(minHand);
      group.add(minPivot);
    }

    const pin = new THREE.Mesh(geometries.centerPin, steelMaterial);
    pin.position.y = 0.168;
    group.add(pin);

    return enableShadows(group);
  },
};
