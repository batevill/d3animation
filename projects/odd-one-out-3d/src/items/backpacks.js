import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const BACKPACKS_ITEM = {
  id: "backpacks",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_front_pocket", "no_top_handle"],
  cellSpacing: { x: 1.22, z: 1.28 },
  contactShadowScale: [1.0, 1.18],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.64,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const packMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0f766e"),
      roughness: 0.66,
      metalness: 0.04,
      roughnessMap: textures.microRoughness,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b45309"),
      roughness: 0.55,
      metalness: 0.05,
    });
    const zipMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9dee6"),
      roughness: 0.22,
      metalness: 0.9,
    });

    const geometries = {
      mainBody: createBeveledBoxGeometry(0.64, 0.32, 0.78, 0.14, 0.045),
      pocket: createBeveledBoxGeometry(0.48, 0.14, 0.34, 0.08, 0.025),
      zipLine: new THREE.BoxGeometry(0.42, 0.022, 0.022),
      zipPull: new THREE.BoxGeometry(0.036, 0.03, 0.06),
      topHandle: new THREE.TorusGeometry(0.11, 0.028, 10, 24, Math.PI),
      patch: createBeveledBoxGeometry(0.11, 0.02, 0.08, 0.015, 0.004),
    };

    return makeResourceBundle({
      materials: [packMat, trimMat, zipMat],
      geometries,
      extra: { packMat, trimMat, zipMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, packMat, trimMat, zipMat } = resources;
    const group = new THREE.Group();

    const noPocket = isOdd && diffType === "no_front_pocket";
    const noHandle = isOdd && diffType === "no_top_handle";

    const body = new THREE.Mesh(geometries.mainBody, packMat);
    group.add(body);

    const patch = new THREE.Mesh(geometries.patch, trimMat);
    patch.position.set(0, 0.315, -0.14);
    group.add(patch);

    if (!noPocket) {
      const pocket = new THREE.Mesh(geometries.pocket, packMat);
      pocket.position.set(0, 0.25, 0.18);
      group.add(pocket);

      const zip = new THREE.Mesh(geometries.zipLine, zipMat);
      zip.position.set(0, 0.39, 0.1);
      group.add(zip);

      const pull = new THREE.Mesh(geometries.zipPull, trimMat);
      pull.position.set(0.1, 0.39, 0.12);
      group.add(pull);
    }

    if (!noHandle) {
      const handle = new THREE.Mesh(geometries.topHandle, trimMat);
      handle.rotation.x = -Math.PI / 2;
      handle.position.set(0, 0.17, -0.39);
      group.add(handle);
    }

    return enableShadows(group);
  },
};
