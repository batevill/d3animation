import * as THREE from "three";

/**
 * Builds a high-contrast photographic studio softbox environment cubemap
 * via PMREMGenerator.fromScene so clearcoat polymers and brushed metals get
 * crisp realistic specular highlights without external HDR files.
 */
export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x181614);

  const addPanel = (w, h, colorRgb, pos, lookAtPos = [0, 0, 0]) => {
    const color = new THREE.Color().setRGB(colorRgb[0], colorRgb[1], colorRgb[2]);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAtPos[0], lookAtPos[1], lookAtPos[2]);
    envScene.add(mesh);
  };

  // Large warm-white overhead main softbox
  addPanel(14, 10, [3.4, 3.25, 3.0], [-2.5, 11, 2.5]);
  // Cool side fill card for crisp highlight edge separation
  addPanel(10, 14, [1.5, 1.75, 2.15], [11, 5.5, 2]);
  // Warm amber rim light strip behind objects
  addPanel(16, 4.5, [2.8, 2.25, 1.7], [0, 6.5, -10]);
  // Subtle lower bounce card
  addPanel(18, 18, [0.42, 0.38, 0.34], [0, -7, 0]);
  // Dark negative-fill side card to deepen glossy curvature contrast
  addPanel(12, 12, [0.06, 0.06, 0.07], [-11, 4, -2]);

  const envRT = pmrem.fromScene(envScene, 0.035);

  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  pmrem.dispose();

  return envRT.texture;
}
