import * as THREE from "three";
import { enableShadows, makeResourceBundle } from "./itemUtils.js";

function buildMouseShellGeometry() {
  const geo = new THREE.SphereGeometry(0.42, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.54);
  geo.scale(0.68, 0.58, 1.18);
  geo.computeVertexNormals();
  return geo;
}

export const MICE_ITEM = {
  id: "mice",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_wheel", "no_seam"],
  cellSpacing: { x: 1.2, z: 1.28 },
  contactShadowScale: [0.82, 1.24],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.94,
  revealTiltX: 0.28,
  revealSpin: 0.34,

  createSharedResources(textures) {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#2b303a"),
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.25,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9dee6"),
      roughness: 0.22,
      metalness: 0.88,
      envMapIntensity: 1.4,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#101318"),
      roughness: 0.65,
    });

    const geometries = {
      shell: buildMouseShellGeometry(),
      base: new THREE.CylinderGeometry(0.28, 0.28, 0.03, 36),
      wheel: new THREE.CylinderGeometry(0.056, 0.056, 0.055, 24),
      wheelWell: new THREE.BoxGeometry(0.072, 0.075, 0.145),
      centerSeam: new THREE.BoxGeometry(0.016, 0.035, 0.32),
      crossSeam: new THREE.TorusGeometry(0.26, 0.008, 8, 32, Math.PI * 0.92),
    };
    geometries.base.scale(1.0, 1.0, 1.72);

    return makeResourceBundle({
      materials: [bodyMat, wheelMat, seamMat],
      geometries,
      extra: { bodyMat, wheelMat, seamMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, bodyMat, wheelMat, seamMat } = resources;
    const group = new THREE.Group();

    const base = new THREE.Mesh(geometries.base, seamMat);
    base.position.y = 0.015;
    group.add(base);

    const shell = new THREE.Mesh(geometries.shell, bodyMat);
    shell.position.y = 0.015;
    group.add(shell);

    const noWheel = isOdd && diffType === "no_wheel";
    const noSeam = isOdd && diffType === "no_seam";

    if (!noSeam) {
      const centerSeam = new THREE.Mesh(geometries.centerSeam, seamMat);
      centerSeam.position.set(0, 0.222, -0.22);
      centerSeam.rotation.x = 0.32;
      group.add(centerSeam);

      const crossSeam = new THREE.Mesh(geometries.crossSeam, seamMat);
      crossSeam.rotation.x = Math.PI / 2;
      crossSeam.position.set(0, 0.195, -0.02);
      group.add(crossSeam);
    }

    if (!noWheel) {
      const well = new THREE.Mesh(geometries.wheelWell, seamMat);
      well.position.set(0, 0.215, -0.23);
      well.rotation.x = 0.32;
      group.add(well);

      const wheel = new THREE.Mesh(geometries.wheel, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.242, -0.23);
      group.add(wheel);
    }

    return enableShadows(group);
  },
};
