import * as THREE from "three";
import { createLatheGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

export const THERMOSES_ITEM = {
  id: "thermoses",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["open_cap", "no_band"],
  cellSpacing: { x: 1.24, z: 1.38 },
  contactShadowScale: [0.58, 1.72],
  contactShadowRotationY: 0.54,
  contactShadowOpacity: 0.58,
  revealLift: 1.12,
  revealTiltX: 0.16,
  revealSpin: 0.22,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd6de"),
      roughness: 0.22,
      metalness: 0.92,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.45,
    });
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f7a8c"),
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.4,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1e232b"),
      roughness: 0.48,
      metalness: 0.15,
    });

    const bodyGeo = createLatheGeometry(
      [
        [0.0, -0.62],
        [0.2, -0.62],
        [0.215, -0.58],
        [0.215, 0.28],
        [0.185, 0.36],
        [0.155, 0.39],
        [0.155, 0.5],
        [0.0, 0.5],
      ],
      40
    );

    const geometries = {
      body: bodyGeo,
      band: new THREE.CylinderGeometry(0.22, 0.22, 0.24, 36),
      stopper: new THREE.CylinderGeometry(0.135, 0.145, 0.1, 32),
      cap: new THREE.CylinderGeometry(0.195, 0.216, 0.28, 36),
      capTop: new THREE.CylinderGeometry(0.18, 0.195, 0.04, 36),
    };

    return makeResourceBundle({
      materials: [steelMat, bandMat, darkMat],
      geometries,
      extra: { steelMat, bandMat, darkMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat, bandMat, darkMat } = resources;
    const outer = new THREE.Group();
    const flask = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, steelMat);
    flask.add(body);

    if (!(isOdd && diffType === "no_band")) {
      const band = new THREE.Mesh(geometries.band, bandMat);
      band.position.y = -0.05;
      flask.add(band);
    }

    const openCap = isOdd && diffType === "open_cap";
    if (openCap) {
      const stopper = new THREE.Mesh(geometries.stopper, darkMat);
      stopper.position.y = 0.54;
      flask.add(stopper);
    } else {
      const cap = new THREE.Mesh(geometries.cap, steelMat);
      cap.position.y = 0.49;
      flask.add(cap);

      const capTop = new THREE.Mesh(geometries.capTop, darkMat);
      capTop.position.y = 0.64;
      flask.add(capTop);
    }

    flask.rotation.x = Math.PI / 2;
    flask.rotation.z = -0.54;
    flask.position.y = 0.22;
    outer.add(flask);
    return enableShadows(outer);
  },
};
