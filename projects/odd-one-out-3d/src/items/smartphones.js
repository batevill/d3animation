import * as THREE from "three";
import { createBeveledBoxGeometry, createCanvasTexture, enableShadows, makeResourceBundle } from "./itemUtils.js";

function createLitScreenTexture() {
  return createCanvasTexture(256, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#1d4ed8");
    grad.addColorStop(0.5, "#7c3aed");
    grad.addColorStop(1, "#ec4899");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "800 68px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("10:10", w / 2, 130);

    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.roundRect(40, h - 110, w - 80, 48, 24);
    ctx.fill();
  });
}

export const SMARTPHONES_ITEM = {
  id: "smartphones",
  defaultGrid: { cols: 4, rows: 5 },
  supportedDiffs: ["missing_lens", "screen_on"],
  cellSpacing: { x: 1.2, z: 1.32 },
  contactShadowScale: [0.78, 1.36],
  contactShadowRotationY: 0,
  contactShadowOpacity: 0.62,
  revealLift: 0.96,
  revealTiltX: 0.24,
  revealSpin: 0.3,

  createSharedResources(textures) {
    const screenTex = createLitScreenTexture();
    const frameMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#293446"),
      roughness: 0.28,
      metalness: 0.78,
      roughnessMap: textures.microRoughness,
      envMapIntensity: 1.3,
    });
    const backGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#36455e"),
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.35,
    });
    const islandMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#232d3d"),
      roughness: 0.18,
      metalness: 0.2,
      clearcoat: 0.85,
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0c1118"),
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0,
      envMapIntensity: 1.6,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d0d7e0"),
      roughness: 0.18,
      metalness: 0.95,
    });
    const darkScreenMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0c0e14"),
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      envMapIntensity: 1.5,
    });
    const litScreenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: screenTex,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });

    const geometries = {
      body: createBeveledBoxGeometry(0.5, 0.075, 0.98, 0.08, 0.018),
      island: createBeveledBoxGeometry(0.24, 0.025, 0.25, 0.04, 0.008),
      lensRing: new THREE.CylinderGeometry(0.052, 0.052, 0.022, 24),
      lensGlass: new THREE.CylinderGeometry(0.038, 0.038, 0.026, 20),
      flash: new THREE.CylinderGeometry(0.02, 0.02, 0.02, 16),
      screen: createBeveledBoxGeometry(0.44, 0.012, 0.9, 0.055, 0.004),
    };

    return makeResourceBundle({
      materials: [frameMat, backGlassMat, islandMat, lensMat, chromeMat, darkScreenMat, litScreenMat],
      geometries,
      textures: [screenTex],
      extra: { frameMat, backGlassMat, islandMat, lensMat, chromeMat, darkScreenMat, litScreenMat },
    });
  },

  buildInstance({ isOdd, diffType, resources }) {
    const { geometries, frameMat, backGlassMat, islandMat, lensMat, chromeMat, darkScreenMat, litScreenMat } =
      resources;
    const group = new THREE.Group();

    const body = new THREE.Mesh(geometries.body, diffType === "screen_on" ? frameMat : backGlassMat);
    group.add(body);

    if (diffType === "screen_on") {
      const lit = isOdd;
      const screen = new THREE.Mesh(geometries.screen, lit ? litScreenMat : darkScreenMat);
      screen.position.y = 0.072;
      group.add(screen);
    } else {
      const island = new THREE.Mesh(geometries.island, islandMat);
      island.position.set(-0.1, 0.072, -0.32);
      group.add(island);

      const lensCoords = [
        [-0.15, -0.37],
        [-0.15, -0.27],
        [-0.05, -0.32],
      ];
      const count = isOdd && diffType === "missing_lens" ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const [lx, lz] = lensCoords[i];
        const ring = new THREE.Mesh(geometries.lensRing, chromeMat);
        ring.position.set(lx, 0.095, lz);
        group.add(ring);

        const glass = new THREE.Mesh(geometries.lensGlass, lensMat);
        glass.position.set(lx, 0.097, lz);
        group.add(glass);
      }

      const flash = new THREE.Mesh(geometries.flash, chromeMat);
      flash.position.set(-0.045, 0.094, -0.4);
      group.add(flash);
    }

    return enableShadows(group);
  },
};
