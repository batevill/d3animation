import * as THREE from "three";
import { enableShadows } from "./itemUtils.js";

const SPRINKLES = [
  { x: 0.24, z: 0.05, r: 0.4 },
  { x: -0.22, z: 0.12, r: 1.2 },
  { x: 0.08, z: -0.24, r: 0.8 },
  { x: -0.14, z: -0.22, r: 2.1 },
  { x: 0.19, z: 0.18, r: 1.7 },
  { x: -0.02, z: 0.26, r: 0.2 },
  { x: 0.26, z: -0.12, r: 2.5 },
  { x: -0.26, z: -0.05, r: 1.0 },
];

export const DONUTS_ITEM = {
  id: "donuts",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["no_hole", "no_icing"],
  cellSpacing: { x: 1.24, z: 1.22 },
  contactShadowScale: [1.14, 1.14],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.92,
  revealTiltX: 0.32,
  revealSpin: 0.4,

  createSharedResources(textures) {
    const doughMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cf9354"), // Golden baked donut dough
      roughness: 0.72,
      metalness: 0.02,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 0.6,
    });

    const icingMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e85d88"), // Glossy strawberry glaze
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
    });

    const sprinkleColors = ["#ffffff", "#fcd34d", "#38bdf8", "#a3e635"];
    const sprinkleMats = sprinkleColors.map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          roughness: 0.28,
          metalness: 0.04,
        })
    );

    const filledBunGeo = new THREE.SphereGeometry(0.45, 36, 24);
    filledBunGeo.scale(1, 0.44, 1);

    const filledIcingGeo = new THREE.SphereGeometry(0.445, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
    filledIcingGeo.scale(1, 0.45, 1);

    const geometries = {
      dough: new THREE.TorusGeometry(0.285, 0.165, 22, 48),
      icing: new THREE.TorusGeometry(0.285, 0.155, 20, 48, Math.PI * 2),
      filledBun: filledBunGeo,
      filledIcing: filledIcingGeo,
      sprinkle: new THREE.CapsuleGeometry(0.015, 0.048, 4, 8),
    };

    return {
      materials: [doughMaterial, icingMaterial, ...sprinkleMats],
      doughMaterial,
      icingMaterial,
      sprinkleMats,
      geometries,
      dispose() {
        Object.values(geometries).forEach((g) => g.dispose());
        doughMaterial.dispose();
        icingMaterial.dispose();
        sprinkleMats.forEach((m) => m.dispose());
      },
    };
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, doughMaterial, icingMaterial, sprinkleMats } = resources;
    const group = new THREE.Group();

    const noHole = isOdd && diffType === "no_hole";
    const noIcing = isOdd && diffType === "no_icing";

    if (noHole) {
      const bun = new THREE.Mesh(geometries.filledBun, doughMaterial);
      bun.position.y = 0.165;
      group.add(bun);

      if (!noIcing) {
        const cap = new THREE.Mesh(geometries.filledIcing, icingMaterial);
        cap.position.y = 0.18;
        group.add(cap);
      }
    } else {
      const dough = new THREE.Mesh(geometries.dough, doughMaterial);
      dough.rotation.x = Math.PI / 2;
      dough.position.y = 0.165;
      group.add(dough);

      if (!noIcing) {
        const icing = new THREE.Mesh(geometries.icing, icingMaterial);
        icing.rotation.x = Math.PI / 2;
        icing.scale.set(1, 1, 0.85);
        icing.position.y = 0.215;
        group.add(icing);
      }
    }

    if (!noIcing) {
      SPRINKLES.forEach((sp, i) => {
        const mesh = new THREE.Mesh(geometries.sprinkle, sprinkleMats[i % sprinkleMats.length]);
        mesh.rotation.z = Math.PI / 2;
        mesh.rotation.y = sp.r;
        mesh.position.set(noHole ? sp.x * 0.72 : sp.x, noHole ? 0.36 : 0.345, noHole ? sp.z * 0.72 : sp.z);
        group.add(mesh);
      });
    }

    return enableShadows(group);
  },
};
