import * as THREE from "three";
import { createBeveledBoxGeometry, enableShadows } from "./itemUtils.js";

function buildShackleGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, 0.56, 0),
    new THREE.Vector3(-0.18, 0.86, 0),
    new THREE.Vector3(-0.12, 1.02, 0),
    new THREE.Vector3(0.0, 1.07, 0),
    new THREE.Vector3(0.12, 1.02, 0),
    new THREE.Vector3(0.18, 0.86, 0),
    new THREE.Vector3(0.18, 0.52, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 28, 0.056, 14, false);
  geo.computeVertexNormals();
  return geo;
}

export const PADLOCKS_ITEM = {
  id: "padlocks",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_shackle", "no_keyhole"],
  cellSpacing: { x: 1.2, z: 1.32 },
  contactShadowScale: [0.95, 1.3],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.6,
  revealLift: 0.96,
  revealTiltX: 0.16,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const brassMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9a944"),
      roughness: 0.26,
      metalness: 0.9,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.4,
    });

    const steelMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dfe4ea"),
      roughness: 0.16,
      metalness: 0.95,
      envMapIntensity: 1.45,
    });

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#17191f"),
      roughness: 0.65,
      metalness: 0.2,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.68, 0.58, 0.22, 0.08, 0.025),
      shackle: buildShackleGeometry(),
      collar: new THREE.CylinderGeometry(0.08, 0.08, 0.03, 24),
      keyRing: new THREE.CylinderGeometry(0.095, 0.095, 0.025, 24),
      keySlot: new THREE.BoxGeometry(0.036, 0.13, 0.03),
      keyDot: new THREE.CylinderGeometry(0.038, 0.038, 0.03, 18),
    };

    return {
      materials: [brassMaterial, steelMaterial, darkMaterial],
      brassMaterial,
      steelMaterial,
      darkMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        brassMaterial.dispose();
        steelMaterial.dispose();
        darkMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, brassMaterial, steelMaterial, darkMaterial } = resources;
    const outer = new THREE.Group();
    const lock = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, brassMaterial);
    lock.add(body);

    const shackle = new THREE.Mesh(geometries.shackle, steelMaterial);
    if (isOdd && diffType === "open_shackle") {
      // Lift and pivot shackle open on left leg
      shackle.position.set(-0.18, 0.22, 0);
      shackle.rotation.y = 0.65;
      shackle.position.x += 0.18 * Math.cos(0.65);
      shackle.position.z -= 0.18 * Math.sin(0.65);
    }
    lock.add(shackle);

    if (!(isOdd && diffType === "no_keyhole")) {
      const keyRing = new THREE.Mesh(geometries.keyRing, steelMaterial);
      keyRing.rotation.x = Math.PI / 2;
      keyRing.position.set(0, 0.29, 0.106);
      lock.add(keyRing);

      const keyDot = new THREE.Mesh(geometries.keyDot, darkMaterial);
      keyDot.rotation.x = Math.PI / 2;
      keyDot.position.set(0, 0.32, 0.112);
      lock.add(keyDot);

      const keySlot = new THREE.Mesh(geometries.keySlot, darkMaterial);
      keySlot.position.set(0, 0.26, 0.112);
      lock.add(keySlot);
    }

    // Lie flat on tabletop with front keyhole facing upward (+Y)
    lock.rotation.x = -Math.PI / 2;
    lock.position.set(0, 0.112, 0.35);
    outer.add(lock);
    return enableShadows(outer);
  },
};
