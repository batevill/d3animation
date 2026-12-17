import * as THREE from "three";
import { computeSeamlessNormals } from "./itemUtils.js";

/**
 * Creates a smooth sinusoidal/trapezoidal vertical-ribbed cylindrical skirt BufferGeometry.
 * When ribDepth === 0, produces a completely smooth glossy skirt (for smooth_skirt diff).
 */
function buildRibbedSkirtGeometry({
  radius = 0.405,
  yBottom = 0.092,
  yTop = 0.285,
  ribCount = 28,
  ribDepth = 0.017,
  angularSegments = 168,
  heightSegments = 6,
}) {
  const cols = angularSegments + 1;
  const rows = heightSegments + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy < rows; iy++) {
    const v = iy / heightSegments;
    const y = THREE.MathUtils.lerp(yBottom, yTop, v);
    // Smoothly taper ribs near top shoulder & bottom edge so shading joins seamlessly
    const edgeTaper = Math.sin(Math.PI * Math.min(1, Math.max(0, v * 1.15 - 0.05))) ** 0.45;
    // Slight realistic draft angle (mold taper from bottom to top)
    const baseR = radius - v * 0.01;

    for (let ix = 0; ix < cols; ix++) {
      const u = ix / angularSegments;
      const theta = u * Math.PI * 2;
      const wave = 0.5 + 0.5 * Math.cos(ribCount * theta);
      const flute = Math.pow(wave, 1.55) * ribDepth * edgeTaper;
      const r = baseR + flute;

      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < heightSegments; iy++) {
    for (let ix = 0; ix < angularSegments; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return computeSeamlessNormals(geo);
}

/**
 * Builds upper beveled shoulder, recessed top dish, optional embossed inner ring,
 * and subtle center injection-mold dimple via LatheGeometry.
 * Ordered bottom->outer->top->center so LatheGeometry normals point outward & +Y upward.
 */
function buildCapCrownGeometry({ hasInnerRing = true, hasDoubleRing = false } = {}) {
  const pts = [
    // Inner hollow cavity wall (dy < 0 -> normal points inward toward center)
    new THREE.Vector2(0.395, 0.092),
    new THREE.Vector2(0.358, 0.092),
    new THREE.Vector2(0.358, 0.278),
    new THREE.Vector2(0.386, 0.278),
    // Outer beveled shoulder curving upward (dy > 0 -> normal points outward)
    new THREE.Vector2(0.398, 0.283),
    new THREE.Vector2(0.392, 0.316),
    new THREE.Vector2(0.376, 0.339),
    new THREE.Vector2(0.354, 0.346),
    // Top rim & gentle recessed dish going inward (dr < 0 -> normal points +Y upward)
    new THREE.Vector2(0.318, 0.344),
    new THREE.Vector2(0.296, 0.316),
  ];

  if (hasInnerRing) {
    pts.push(
      new THREE.Vector2(0.258, 0.316),
      new THREE.Vector2(0.246, 0.335),
      new THREE.Vector2(0.228, 0.335),
      new THREE.Vector2(0.215, 0.316),
    );
  }

  if (hasDoubleRing) {
    pts.push(
      new THREE.Vector2(0.182, 0.316),
      new THREE.Vector2(0.172, 0.332),
      new THREE.Vector2(0.155, 0.332),
      new THREE.Vector2(0.145, 0.316),
    );
  }

  pts.push(
    new THREE.Vector2(0.036, 0.316),
    new THREE.Vector2(0.022, 0.323),
    new THREE.Vector2(0.0, 0.317),
  );

  const geo = new THREE.LatheGeometry(pts, 72);
  return computeSeamlessNormals(geo);
}

/**
 * Builds bottom tamper-evident collar band.
 */
function buildTamperBandGeometry() {
  const pts = [
    new THREE.Vector2(0.374, 0.008),
    new THREE.Vector2(0.418, 0.008),
    new THREE.Vector2(0.422, 0.022),
    new THREE.Vector2(0.414, 0.062),
    new THREE.Vector2(0.378, 0.062),
    new THREE.Vector2(0.374, 0.008),
  ];
  const geo = new THREE.LatheGeometry(pts, 64);
  return computeSeamlessNormals(geo);
}

export const CAPS_ITEM = {
  id: "caps",
  defaultGrid: { cols: 5, rows: 6 },
  supportedDiffs: ["smooth_skirt", "missing_ring", "double_ring", "no_tamper_band"],
  cellSpacing: { x: 1.06, z: 1.06 },
  contactShadowScale: [1.04, 1.04],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.65,
  revealLift: 0.92,
  revealTiltX: -0.52,

  createSharedResources(textures) {
    const capMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#c01e2e"), // Deep glossy ruby bottle-cap red
      roughness: 0.26,
      metalness: 0.06,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });

    const linerMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ece8df"),
      roughness: 0.55,
      metalness: 0.02,
      envMapIntensity: 0.6,
    });

    const sharedGeos = {
      ribbedSkirt: buildRibbedSkirtGeometry({ ribDepth: 0.017 }),
      smoothSkirt: buildRibbedSkirtGeometry({ ribDepth: 0.0 }),
      crownNormal: buildCapCrownGeometry({ hasInnerRing: true, hasDoubleRing: false }),
      crownNoRing: buildCapCrownGeometry({ hasInnerRing: false, hasDoubleRing: false }),
      crownDoubleRing: buildCapCrownGeometry({ hasInnerRing: true, hasDoubleRing: true }),
      tamperBand: buildTamperBandGeometry(),
      bridgeTab: new THREE.BoxGeometry(0.022, 0.036, 0.02),
      linerDisc: new THREE.CylinderGeometry(0.354, 0.354, 0.03, 48),
    };

    return {
      materials: [capMaterial, linerMaterial],
      baseCapMaterial: capMaterial,
      linerMaterial,
      geometries: sharedGeos,
      dispose() {
        Object.values(sharedGeos).forEach((g) => g.dispose());
        capMaterial.dispose();
        linerMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources, rng }) {
    const { geometries, baseCapMaterial, linerMaterial } = resources;
    const group = new THREE.Group();

    const useSmoothSkirt = isOdd && diffType === "smooth_skirt";
    const useNoRing = isOdd && diffType === "missing_ring";
    const useDoubleRing = isOdd && diffType === "double_ring";
    const skipTamperBand = isOdd && diffType === "no_tamper_band";

    const capMat = baseCapMaterial;

    const skirtMesh = new THREE.Mesh(
      useSmoothSkirt ? geometries.smoothSkirt : geometries.ribbedSkirt,
      capMat
    );
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    group.add(skirtMesh);

    const crownGeo = useNoRing
      ? geometries.crownNoRing
      : useDoubleRing
      ? geometries.crownDoubleRing
      : geometries.crownNormal;
    const crownMesh = new THREE.Mesh(crownGeo, capMat);
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;
    group.add(crownMesh);

    // Realistic pale sealing gasket visible inside underside when cap lifts
    const liner = new THREE.Mesh(geometries.linerDisc, linerMaterial);
    liner.position.y = 0.255;
    group.add(liner);

    if (!skipTamperBand) {
      const band = new THREE.Mesh(geometries.tamperBand, capMat);
      band.castShadow = true;
      band.receiveShadow = true;
      group.add(band);

      const bridgeCount = 12;
      for (let i = 0; i < bridgeCount; i++) {
        const a = (i / bridgeCount) * Math.PI * 2;
        const tab = new THREE.Mesh(geometries.bridgeTab, capMat);
        tab.position.set(Math.cos(a) * 0.398, 0.077, Math.sin(a) * 0.398);
        tab.rotation.y = -a;
        group.add(tab);
      }
    }

    // Tiny natural rotation variation per cap so ribs catch slightly varied highlights
    group.rotation.y = rng() * Math.PI * 2;
    return group;
  },
};
