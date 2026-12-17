import * as THREE from "three";
import { enableShadows } from "./itemUtils.js";

export const BATTERIES_ITEM = {
  id: "batteries",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_terminal", "no_gold_band"],
  cellSpacing: { x: 1.24, z: 1.32 },
  contactShadowScale: [0.58, 1.66],
  contactShadowRotationY: 0.56,
  contactShadowOpacity: 0.52,
  revealLift: 1.15,
  revealTiltX: 0.16,
  revealSpin: 0.2,

  createSharedResources(textures) {
    const charcoalMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1f232c"),
      roughness: 0.25,
      metalness: 0.45,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.2,
    });

    const copperMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cf7b34"), // Iconic copper-top alkaline battery band
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.4,
    });

    const chromeMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#e6eaef"),
      roughness: 0.18,
      metalness: 0.95,
      envMapIntensity: 1.45,
    });

    const geometries = {
      darkBody: new THREE.CylinderGeometry(0.185, 0.185, 0.96, 36),
      copperBand: new THREE.CylinderGeometry(0.186, 0.186, 0.42, 36),
      bottomCap: new THREE.CylinderGeometry(0.185, 0.175, 0.045, 36),
      topShoulder: new THREE.CylinderGeometry(0.175, 0.186, 0.035, 36),
      plusNub: new THREE.CylinderGeometry(0.072, 0.078, 0.085, 24),
    };

    return {
      materials: [charcoalMaterial, copperMaterial, chromeMaterial],
      charcoalMaterial,
      copperMaterial,
      chromeMaterial,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        charcoalMaterial.dispose();
        copperMaterial.dispose();
        chromeMaterial.dispose();
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, charcoalMaterial, copperMaterial, chromeMaterial } = resources;
    const outer = new THREE.Group();
    const cell = new THREE.Group();

    const body = new THREE.Mesh(geometries.darkBody, charcoalMaterial);
    body.position.y = -0.21;
    cell.add(body);

    const noGold = isOdd && diffType === "no_gold_band";
    const band = new THREE.Mesh(geometries.copperBand, noGold ? charcoalMaterial : copperMaterial);
    band.position.y = 0.48;
    cell.add(band);

    const topShoulder = new THREE.Mesh(geometries.topShoulder, noGold ? charcoalMaterial : copperMaterial);
    topShoulder.position.y = 0.706;
    cell.add(topShoulder);

    const bottom = new THREE.Mesh(geometries.bottomCap, chromeMaterial);
    bottom.position.y = -0.71;
    cell.add(bottom);

    if (!(isOdd && diffType === "no_terminal")) {
      const nub = new THREE.Mesh(geometries.plusNub, chromeMaterial);
      nub.position.y = 0.76;
      cell.add(nub);
    }

    cell.rotation.x = Math.PI / 2;
    cell.rotation.z = -0.56;
    cell.position.y = 0.186;
    outer.add(cell);
    return enableShadows(outer);
  },
};
