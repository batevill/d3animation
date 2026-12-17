import * as THREE from "three";
import { createBeveledBoxGeometry, createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const SOCKETS_ITEM = {
  id: "sockets",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["rotated_holes", "one_hole"],
  cellSpacing: { x: 1.22, z: 1.22 },
  contactShadowScale: [1.06, 1.06],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.32,

  createSharedResources(textures) {
    const plasticMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f3f1eb"),
      roughness: 0.2,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });
    const holeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#14171c"),
      roughness: 0.75,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e0b850"),
      roughness: 0.22,
      metalness: 0.92,
      envMapIntensity: 1.4,
    });

    const wellRingGeo = createLatheGeometry(
      [
        [0.24, 0.075],
        [0.28, 0.125],
        [0.3, 0.125],
        [0.3, 0.075],
      ],
      48
    );

    const geometries = {
      plate: createBeveledBoxGeometry(0.76, 0.095, 0.76, 0.1, 0.022),
      wellRing: wellRingGeo,
      wellFloor: new THREE.CylinderGeometry(0.245, 0.245, 0.025, 40),
      hole: new THREE.CylinderGeometry(0.044, 0.044, 0.028, 24),
      screw: new THREE.CylinderGeometry(0.022, 0.022, 0.028, 16),
      clip: new THREE.BoxGeometry(0.036, 0.04, 0.055),
    };

    return makeResourceBundle({
      materials: [plasticMat, holeMat, brassMat],
      geometries,
      extra: { plasticMat, holeMat, brassMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, plasticMat, holeMat, brassMat } = resources;
    const group = new THREE.Group();

    const plate = new THREE.Mesh(geometries.plate, plasticMat);
    group.add(plate);

    const wellRing = new THREE.Mesh(geometries.wellRing, plasticMat);
    group.add(wellRing);

    const floor = new THREE.Mesh(geometries.wellFloor, plasticMat);
    floor.position.y = 0.088;
    group.add(floor);

    const rotated = isOdd && diffType === "rotated_holes";
    const oneHole = isOdd && diffType === "one_hole";

    const holeGroup = new THREE.Group();
    if (rotated) holeGroup.rotation.y = Math.PI / 2;

    const h1 = new THREE.Mesh(geometries.hole, holeMat);
    h1.position.set(-0.115, 0.095, 0);
    holeGroup.add(h1);

    if (!oneHole) {
      const h2 = new THREE.Mesh(geometries.hole, holeMat);
      h2.position.set(0.115, 0.095, 0);
      holeGroup.add(h2);
    }

    for (const cz of [-0.22, 0.22]) {
      const clip = new THREE.Mesh(geometries.clip, brassMat);
      clip.position.set(0, 0.105, cz);
      holeGroup.add(clip);
    }

    const screw = new THREE.Mesh(geometries.screw, brassMat);
    screw.position.set(0, 0.095, 0);
    holeGroup.add(screw);

    group.add(holeGroup);
    return enableShadows(group);
  },
};
