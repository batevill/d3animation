import * as THREE from "three";

/**
 * Averages computed vertex normals across coincident UV seam vertices (theta=0 / 2*PI)
 * so cylindrical and lathe meshes render without a vertical highlight seam.
 */
export function computeSeamlessNormals(geo) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const buckets = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)}_${Math.round(pos.getY(i) * 1000)}_${Math.round(pos.getZ(i) * 1000)}`;
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(i);
  }
  const sum = new THREE.Vector3();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    sum.set(0, 0, 0);
    for (const idx of list) {
      sum.x += norm.getX(idx);
      sum.y += norm.getY(idx);
      sum.z += norm.getZ(idx);
    }
    if (sum.lengthSq() > 1e-8) {
      sum.normalize();
      for (const idx of list) {
        norm.setXYZ(idx, sum.x, sum.y, sum.z);
      }
    }
  }
  norm.needsUpdate = true;
  return geo;
}

/**
 * Creates a rounded 2D rectangle Shape centered at (0, 0).
 */
export function createRoundedRectShape(w, h, r) {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.49, hh * 0.49);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

/**
 * Builds an extruded rounded box centered horizontally and resting cleanly on y = 0..depth.
 */
export function createBeveledBoxGeometry(w, h, d, radius = 0.06, bevel = 0.022) {
  const shape = createRoundedRectShape(w - bevel * 2, d - bevel * 2, Math.max(0.01, radius - bevel));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, h - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // Extrude runs along +Z; rotate so extrusion height sits on +Y resting at y = 0
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  const minY = geo.boundingBox.min.y;
  geo.translate(0, -minY, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds shadow flags uniformly to all descendant meshes in a Group.
 */
export function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return obj;
}

/**
 * Builds a seamless LatheGeometry from [r, y] pairs or Vector2 points.
 */
export function createLatheGeometry(points, segments = 48) {
  const vecs = points.map((p) => (p instanceof THREE.Vector2 ? p : new THREE.Vector2(p[0], p[1])));
  return computeSeamlessNormals(new THREE.LatheGeometry(vecs, segments));
}

/**
 * Builds a smooth TubeGeometry from [x, y, z] tuples or Vector3 points.
 */
export function createTubeGeometry(points, radius = 0.03, tubularSegments = 24, radialSegments = 12, closed = false) {
  const vecs = points.map((p) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(vecs, closed);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, closed);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Extrudes a 2D Shape along +Y (horizontal tabletop plane) resting cleanly at y = 0.
 */
export function createFlatExtrudeGeometry(
  shape,
  {
    depth = 0.08,
    bevelEnabled = true,
    bevelThickness = 0.012,
    bevelSize = 0.01,
    bevelSegments = 2,
    curveSegments = 16,
  } = {}
) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, depth),
    bevelEnabled,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a 2D star Shape centered at (0, 0).
 */
export function createStarShape(points = 5, outerR = 0.42, innerR = 0.19) {
  const shape = new THREE.Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / total) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Creates a procedural CanvasTexture and configures color space and anisotropy.
 */
export function createCanvasTexture(width, height, drawFn, { isColor = true } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Standard resource bundle helper ensuring all geometries, materials, and textures dispose cleanly.
 */
export function makeResourceBundle({ materials, geometries, textures = [], extra = {} }) {
  return {
    materials,
    geometries,
    ...extra,
    dispose() {
      Object.values(geometries).forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
