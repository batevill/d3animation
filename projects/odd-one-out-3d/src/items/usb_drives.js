import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const USB_DRIVES_ITEM = {
  id: "usb_drives",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_cap", "no_loop"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.62, 1.48],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 0.96,
  revealTiltX: 0.22,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1d4ed8"),
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e1e6ed"),
      roughness: 0.16,
      metalness: 0.95,
      envMapIntensity: 1.5,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181b22"),
      roughness: 0.6,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.32, 0.13, 0.58, 0.06, 0.018),
      collar: createBeveledBoxGeometry(0.33, 0.135, 0.05, 0.04, 0.01),
      cap: createBeveledBoxGeometry(0.32, 0.13, 0.3, 0.06, 0.018),
      usbPlug: createBeveledBoxGeometry(0.21, 0.075, 0.24, 0.012, 0.004),
      usbHole: new THREE.BoxGeometry(0.048, 0.082, 0.048),
      loop: new THREE.TorusGeometry(0.075, 0.016, 10, 24),
    };

    return makeResourceBundle({
      materials: [bodyMat, steelMat, darkMat],
      geometries,
      extra: { bodyMat, steelMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, steelMat, darkMat } = resources;
    const group = new THREE.Group();

    const noCap = isOdd && diffType === "no_cap";
    const noLoop = isOdd && diffType === "no_loop";

    const body = new THREE.Mesh(geometries.body, bodyMat);
    body.position.z = 0.08;
    group.add(body);

    const collar = new THREE.Mesh(geometries.collar, steelMat);
    collar.position.z = -0.18;
    group.add(collar);

    if (noCap) {
      const plug = new THREE.Mesh(geometries.usbPlug, steelMat);
      plug.position.set(0, 0.028, -0.31);
      group.add(plug);

      for (const hx of [-0.048, 0.048]) {
        const hole = new THREE.Mesh(geometries.usbHole, darkMat);
        hole.position.set(hx, 0.066, -0.33);
        group.add(hole);
      }
    } else {
      const cap = new THREE.Mesh(geometries.cap, steelMat);
      cap.position.z = -0.34;
      group.add(cap);
    }

    if (!noLoop) {
      const loop = new THREE.Mesh(geometries.loop, steelMat);
      loop.rotation.x = Math.PI / 2;
      loop.position.set(0, 0.065, 0.41);
      group.add(loop);
    }

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
