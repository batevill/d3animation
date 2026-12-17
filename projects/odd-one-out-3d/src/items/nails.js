import * as THREE from "three";
import { createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const NAILS_ITEM = {
  id: "nails",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_head", "bent_nail"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.46, 1.62],
  contactShadowRotationY: 0.56,
  contactShadowOpacity: 0.54,
  revealLift: 0.98,
  revealTiltX: 0.2,
  revealSpin: 0.28,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e1e6ed"),
      roughness: 0.16,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const bentShankGeo = createTubeGeometry(
      [
        [0.0, 0.52, 0.0],
        [0.0, 0.06, 0.0],
        [0.16, -0.42, 0.0],
      ],
      0.045,
      20,
      14
    );

    const geometries = {
      head: new THREE.CylinderGeometry(0.155, 0.145, 0.045, 28),
      collar: new THREE.CylinderGeometry(0.062, 0.046, 0.04, 18),
      shank: new THREE.CylinderGeometry(0.045, 0.045, 1.0, 20),
      bentShank: bentShankGeo,
      tip: new THREE.CylinderGeometry(0.045, 0.004, 0.14, 18),
    };

    return makeResourceBundle({
      materials: [steelMat],
      geometries,
      extra: { steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat } = resources;
    const outer = new THREE.Group();
    const nail = new THREE.Group();

    const noHead = isOdd && diffType === "no_head";
    const bent = isOdd && diffType === "bent_nail";

    if (!noHead) {
      const head = new THREE.Mesh(geometries.head, steelMat);
      head.position.y = 0.54;
      nail.add(head);

      const collar = new THREE.Mesh(geometries.collar, steelMat);
      collar.position.y = 0.5;
      nail.add(collar);
    }

    if (bent) {
      const shank = new THREE.Mesh(geometries.bentShank, steelMat);
      nail.add(shank);

      const tip = new THREE.Mesh(geometries.tip, steelMat);
      tip.position.set(0.18, -0.48, 0);
      tip.rotation.z = 0.32;
      nail.add(tip);
    } else {
      const shank = new THREE.Mesh(geometries.shank, steelMat);
      nail.add(shank);

      const tip = new THREE.Mesh(geometries.tip, steelMat);
      tip.position.y = -0.57;
      nail.add(tip);
    }

    nail.rotation.x = Math.PI / 2;
    nail.rotation.z = -0.56;
    nail.position.y = 0.15;
    outer.add(nail);
    return enableShadows(outer);
  },
};
