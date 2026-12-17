import * as THREE from "three";
import { createTubeGeometry, enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildPaperclipGeo(variant = "normal") {
  const pts = [
    [0.14, 0.025, 0.26],
    [0.14, 0.025, -0.26],
    [0.11, 0.025, -0.4],
    [0.0, 0.025, -0.44],
    [-0.11, 0.025, -0.4],
    [-0.14, 0.025, -0.26],
    [-0.14, 0.025, 0.3],
    [-0.11, 0.025, 0.42],
    [0.0, 0.025, 0.45],
    [0.11, 0.025, 0.42],
    [0.14, 0.025, 0.3],
    [0.14, 0.025, -0.22],
  ];

  if (variant === "normal") {
    pts.push(
      [0.09, 0.025, -0.32],
      [0.0, 0.025, -0.34],
      [-0.08, 0.025, -0.31],
      [-0.09, 0.025, 0.16]
    );
  } else if (variant === "unbent_end") {
    pts[0] = [0.32, 0.025, 0.44];
    pts[1] = [0.22, 0.025, -0.05];
    pts.push(
      [0.09, 0.025, -0.32],
      [0.0, 0.025, -0.34],
      [-0.08, 0.025, -0.31],
      [-0.09, 0.025, 0.16]
    );
  }

  return createTubeGeometry(pts, 0.026, 64, 10, false);
}

export const PAPERCLIPS_ITEM = {
  id: "paperclips",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["unbent_end", "no_inner_loop"],
  cellSpacing: { x: 1.04, z: 1.08 },
  contactShadowScale: [0.64, 1.15],
  contactShadowRotationY: 0.38,
  contactShadowOpacity: 0.48,
  revealLift: 0.92,
  revealTiltX: 0.28,
  revealSpin: 0.35,

  createSharedResources(textures) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e6ebf2"),
      roughness: 0.16,
      metalness: 0.96,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.5,
    });

    const geometries = {
      normal: buildPaperclipGeo("normal"),
      unbentEnd: buildPaperclipGeo("unbent_end"),
      noInnerLoop: buildPaperclipGeo("no_inner_loop"),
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

    let geo = geometries.normal;
    if (isOdd && diffType === "unbent_end") geo = geometries.unbentEnd;
    else if (isOdd && diffType === "no_inner_loop") geo = geometries.noInnerLoop;

    const wire = new THREE.Mesh(geo, steelMat);
    wire.rotation.y = -0.38;
    group.add(wire);

    return enableShadows(group);
  },
};
