import * as THREE from "three";
import { createLatheGeometry, createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const POTS_ITEM = {
  id: "pots",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["one_handle", "no_lid_knob"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.2, 1.06],
  contactShadowRotationY: -0.2,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dce2e8"),
      roughness: 0.2,
      metalness: 0.94,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#cbe2ed"),
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.62,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
    });
    const knobMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#232730"),
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 0.6,
    });

    const potBodyGeo = createLatheGeometry(
      [
        [0.0, 0.0],
        [0.34, 0.0],
        [0.36, 0.04],
        [0.36, 0.42],
        [0.39, 0.44],
        [0.35, 0.45],
        [0.33, 0.42],
        [0.33, 0.05],
        [0.0, 0.05],
      ],
      48
    );

    const sideEarGeo = createTubeGeometry(
      [
        [0.35, 0.34, -0.11],
        [0.48, 0.36, -0.07],
        [0.49, 0.36, 0.07],
        [0.35, 0.34, 0.11],
      ],
      0.026,
      18,
      10
    );

    const geometries = {
      body: potBodyGeo,
      sideEar: sideEarGeo,
      lidDisc: new THREE.CylinderGeometry(0.35, 0.35, 0.025, 44),
      lidRim: new THREE.TorusGeometry(0.355, 0.018, 10, 44),
      knobStem: new THREE.CylinderGeometry(0.036, 0.044, 0.06, 20),
      knobTop: new THREE.CylinderGeometry(0.072, 0.055, 0.04, 24),
    };

    return makeResourceBundle({
      materials: [steelMat, lidMat, knobMat],
      geometries,
      extra: { steelMat, lidMat, knobMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat, lidMat, knobMat } = resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, steelMat);
    group.add(body);

    const earRight = new THREE.Mesh(geometries.sideEar, steelMat);
    group.add(earRight);

    if (!(isOdd && diffType === "one_handle")) {
      const earLeft = new THREE.Mesh(geometries.sideEar, steelMat);
      earLeft.rotation.y = Math.PI;
      group.add(earLeft);
    }

    const lid = new THREE.Mesh(geometries.lidDisc, lidMat);
    lid.position.y = 0.44;
    group.add(lid);

    const rim = new THREE.Mesh(geometries.lidRim, steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.445;
    group.add(rim);

    if (!(isOdd && diffType === "no_lid_knob")) {
      const stem = new THREE.Mesh(geometries.knobStem, knobMat);
      stem.position.y = 0.47;
      group.add(stem);

      const knob = new THREE.Mesh(geometries.knobTop, knobMat);
      knob.position.y = 0.51;
      group.add(knob);
    }

    group.rotation.y = -0.2;
    return enableShadows(group);
  },
};
