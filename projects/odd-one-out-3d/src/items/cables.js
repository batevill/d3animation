import * as THREE from "three";
import { createBeveledBoxGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const CABLES_ITEM = {
  id: "cables",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["bent_plug", "no_boot"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.84, 1.48],
  contactShadowRotationY: 0.42,
  contactShadowOpacity: 0.56,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const cordMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2563eb"),
      roughness: 0.46,
      metalness: 0.05,
      clearcoat: 0.28,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.0,
    });
    const housingMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f0f3f7"),
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.8,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e4e9f0"),
      roughness: 0.14,
      metalness: 0.96,
      envMapIntensity: 1.5,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e4b343"),
      roughness: 0.2,
      metalness: 0.94,
    });

    const cordGeo = createTubeGeometry(
      [
        [0.0, 0.068, 0.08],
        [0.0, 0.068, 0.32],
        [-0.14, 0.068, 0.48],
        [-0.24, 0.068, 0.3],
        [-0.12, 0.068, 0.12],
        [0.14, 0.068, 0.18],
        [0.24, 0.068, 0.42],
      ],
      0.042,
      44,
      14,
      false
    );

    const geometries = {
      cord: cordGeo,
      boot: new THREE.CylinderGeometry(0.056, 0.068, 0.14, 24),
      bootRib: new THREE.TorusGeometry(0.064, 0.011, 8, 24),
      housing: createBeveledBoxGeometry(0.18, 0.11, 0.24, 0.035, 0.014),
      plug: createBeveledBoxGeometry(0.135, 0.065, 0.22, 0.015, 0.004),
      goldPin: new THREE.BoxGeometry(0.022, 0.072, 0.04),
    };

    return makeResourceBundle({
      materials: [cordMat, housingMat, steelMat, goldMat],
      geometries,
      extra: { cordMat, housingMat, steelMat, goldMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, cordMat, housingMat, steelMat, goldMat } = resources;
    const group = new THREE.Group();

    const cord = new THREE.Mesh(geometries.cord, cordMat);
    group.add(cord);

    if (!(isOdd && diffType === "no_boot")) {
      const boot = new THREE.Mesh(geometries.boot, housingMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(0, 0.068, 0.02);
      group.add(boot);

      for (const rz of [0.05, 0.01, -0.03]) {
        const rib = new THREE.Mesh(geometries.bootRib, cordMat);
        rib.position.set(0, 0.068, rz);
        group.add(rib);
      }
    }

    const housing = new THREE.Mesh(geometries.housing, housingMat);
    housing.position.set(0, 0.015, -0.16);
    group.add(housing);

    const plugPivot = new THREE.Group();
    plugPivot.position.set(0, 0.04, -0.27);
    if (isOdd && diffType === "bent_plug") {
      plugPivot.rotation.y = 0.62;
    }

    const plug = new THREE.Mesh(geometries.plug, steelMat);
    plug.position.set(0, 0, -0.09);
    plugPivot.add(plug);

    for (const px of [-0.032, 0.032]) {
      const pin = new THREE.Mesh(geometries.goldPin, goldMat);
      pin.position.set(px, 0.032, -0.11);
      plugPivot.add(pin);
    }

    group.add(plugPivot);
    group.rotation.y = -0.35;
    group.scale.setScalar(1.25);
    return enableShadows(group);
  },
};
