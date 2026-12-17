import * as THREE from "three";

/**
 * Builds curved extruded metallic pocket clip geometry for realistic click pens.
 */
function buildClipGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.022, 0.0);
  shape.lineTo(0.022, 0.0);
  shape.lineTo(0.019, 0.44);
  shape.quadraticCurveTo(0.016, 0.48, 0.0, 0.485);
  shape.quadraticCurveTo(-0.016, 0.48, -0.019, 0.44);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

export const PENS_ITEM = {
  id: "pens",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_clip", "two_rings", "clicked_in"],
  cellSpacing: { x: 1.28, z: 1.32 },
  contactShadowScale: [0.34, 1.92],
  contactShadowRotationY: 0.58,
  contactShadowOpacity: 0.44,
  revealLift: 1.38,
  revealTiltX: 0.14,
  revealSpin: 0.18,

  createSharedResources(textures) {
    const barrelMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#163a5f"), // Executive deep navy lacquer
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });

    const chromeMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e8ecef"),
      roughness: 0.16,
      metalness: 0.94,
      envMapIntensity: 1.4,
    });

    const darkMetalMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1f242d"),
      roughness: 0.35,
      metalness: 0.85,
    });

    // Tapered barrel lathe profile (oriented along Y then rotated horizontal)
    const barrelPts = [
      new THREE.Vector2(0.0, -0.58),
      new THREE.Vector2(0.078, -0.58),
      new THREE.Vector2(0.095, -0.15),
      new THREE.Vector2(0.098, 0.35),
      new THREE.Vector2(0.092, 0.68),
      new THREE.Vector2(0.0, 0.68),
    ];

    const sharedGeos = {
      barrel: new THREE.LatheGeometry(barrelPts, 36),
      cone: new THREE.CylinderGeometry(0.078, 0.018, 0.28, 32),
      nib: new THREE.SphereGeometry(0.017, 16, 12),
      gripRing: new THREE.TorusGeometry(0.094, 0.009, 12, 32),
      collar: new THREE.CylinderGeometry(0.096, 0.096, 0.06, 32),
      plunger: new THREE.CylinderGeometry(0.048, 0.048, 0.13, 24),
      clip: buildClipGeometry(),
      clipBridge: new THREE.BoxGeometry(0.036, 0.045, 0.055),
    };

    return {
      materials: [barrelMaterial, chromeMaterial, darkMetalMaterial],
      barrelMaterial,
      chromeMaterial,
      darkMetalMaterial,
      geometries: sharedGeos,
      dispose() {
        Object.values(sharedGeos).forEach((g) => g.dispose());
        barrelMaterial.dispose();
        chromeMaterial.dispose();
        darkMetalMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, barrelMaterial, chromeMaterial, darkMetalMaterial } = resources;
    const outer = new THREE.Group();
    const pen = new THREE.Group();

    const barrel = new THREE.Mesh(geometries.barrel, barrelMaterial);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    pen.add(barrel);

    const cone = new THREE.Mesh(geometries.cone, chromeMaterial);
    cone.position.y = -0.72;
    cone.castShadow = true;
    pen.add(cone);

    const nib = new THREE.Mesh(geometries.nib, darkMetalMaterial);
    nib.position.y = -0.865;
    pen.add(nib);

    // 3 machined grip rings (or 2 when diffType === "two_rings")
    const ringCount = isOdd && diffType === "two_rings" ? 2 : 3;
    for (let i = 0; i < ringCount; i++) {
      const ring = new THREE.Mesh(geometries.gripRing, chromeMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.45 + i * 0.062;
      pen.add(ring);
    }

    const collar = new THREE.Mesh(geometries.collar, chromeMaterial);
    collar.position.y = 0.69;
    collar.castShadow = true;
    pen.add(collar);

    const plunger = new THREE.Mesh(geometries.plunger, chromeMaterial);
    const depressed = isOdd && diffType === "clicked_in";
    plunger.position.y = depressed ? 0.725 : 0.775;
    plunger.castShadow = true;
    pen.add(plunger);

    const skipClip = isOdd && diffType === "no_clip";
    if (!skipClip) {
      const bridge = new THREE.Mesh(geometries.clipBridge, chromeMaterial);
      bridge.position.set(0, 0.635, -0.095);
      pen.add(bridge);

      const clip = new THREE.Mesh(geometries.clip, chromeMaterial);
      clip.position.set(0, 0.415, -0.122);
      clip.castShadow = true;
      pen.add(clip);
    }

    // Lie horizontally on the tabletop at a neat executive diagonal (-33 deg), clip facing up (+Y)
    pen.rotation.x = Math.PI / 2;
    pen.rotation.z = -0.58;
    pen.rotation.y = 0.22; // Slight roll so clip edge catches studio softbox cleanly
    pen.position.y = 0.102;
    outer.add(pen);
    return outer;
  },
};
