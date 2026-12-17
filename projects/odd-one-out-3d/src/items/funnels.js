import * as THREE from "three";
import { createFlatExtrudeGeometry, createLatheGeometry, createRoundedRectShape, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const FUNNELS_ITEM = {
  id: "funnels",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_spout", "no_tab"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.96, 1.38],
  contactShadowRotationY: 0.42,
  contactShadowOpacity: 0.58,
  revealLift: 0.98,
  revealTiltX: 0.22,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const plasticMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#ea580c"),
      roughness: 0.24,
      metalness: 0.03,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
      side: THREE.DoubleSide,
    });

    const coneGeo = createLatheGeometry(
      [
        [0.085, 0.0],
        [0.39, 0.44],
        [0.42, 0.45],
        [0.42, 0.47],
        [0.37, 0.47],
        [0.072, 0.02],
      ],
      48
    );

    const spoutGeo = createLatheGeometry(
      [
        [0.055, -0.36],
        [0.085, 0.0],
        [0.068, 0.0],
        [0.042, -0.36],
      ],
      32
    );

    const tabShape = createRoundedRectShape(0.18, 0.16, 0.06);
    const hole = new THREE.Path();
    hole.absarc(0, 0.02, 0.035, 0, Math.PI * 2, true);
    tabShape.holes.push(hole);

    const geometries = {
      cone: coneGeo,
      spout: spoutGeo,
      tab: createFlatExtrudeGeometry(tabShape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
      }),
    };

    return makeResourceBundle({
      materials: [plasticMat],
      geometries,
      extra: { plasticMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, plasticMat } = resources;
    const outer = new THREE.Group();
    const funnel = new THREE.Group();

    const cone = new THREE.Mesh(geometries.cone, plasticMat);
    funnel.add(cone);

    if (!(isOdd && diffType === "no_spout")) {
      const spout = new THREE.Mesh(geometries.spout, plasticMat);
      funnel.add(spout);
    }

    if (!(isOdd && diffType === "no_tab")) {
      const tab = new THREE.Mesh(geometries.tab, plasticMat);
      tab.position.set(0, 0.44, -0.44);
      funnel.add(tab);
    }

    // Rest tilted forward sideways so both cone bowl, side tab, and narrow stem silhouette pop cleanly
    funnel.rotation.x = Math.PI * 0.36;
    funnel.rotation.z = -0.42;
    funnel.position.set(0, 0.36, 0.05);
    outer.add(funnel);
    return enableShadows(outer);
  },
};
