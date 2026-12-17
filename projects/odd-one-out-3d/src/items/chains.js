import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildOvalLinkGeo(open = false) {
  const arc = open ? Math.PI * 1.36 : Math.PI * 2;
  const geo = new THREE.TorusGeometry(0.165, 0.052, 14, 36, arc);
  geo.scale(1.45, 0.85, 1.0);
  geo.computeVertexNormals();
  return geo;
}

export const CHAINS_ITEM = {
  id: "chains",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["broken_link", "missing_link"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.68, 1.56],
  contactShadowRotationY: 0.45,
  contactShadowOpacity: 0.58,
  revealLift: 0.98,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dde3eb"),
      roughness: 0.18,
      metalness: 0.95,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const geometries = {
      closedLink: buildOvalLinkGeo(false),
      brokenLink: buildOvalLinkGeo(true),
    };

    return makeResourceBundle({
      materials: [steelMat],
      geometries,
      extra: { steelMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, steelMat } = resources;
    const group = new THREE.Group();

    const broken = isOdd && diffType === "broken_link";
    const missing = isOdd && diffType === "missing_link";

    const count = missing ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const z = (i - (count - 1) / 2) * 0.28;
      const isBrokenTarget = broken && i === 1;
      const link = new THREE.Mesh(isBrokenTarget ? geometries.brokenLink : geometries.closedLink, steelMat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = i % 2 === 0 ? 0.38 : -0.38;
      link.position.set(0, 0.14, z);
      group.add(link);
    }

    group.rotation.y = -0.45;
    return enableShadows(group);
  },
};
