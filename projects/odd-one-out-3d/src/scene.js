import * as THREE from "three";
import catalog from "../data/catalog.json";
import { createStudioEnvironment } from "./studioEnv.js";
import {
  createContactShadowTexture,
  createMicroGrainRoughnessMap,
  createRevealRingTexture,
  createStoneTableTextures,
} from "./textures.js";
import { getItemDefinition } from "./items/registry.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeOutCubic(x) {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(x) {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function createOddOneOut3DScene({
  canvas,
  timeline,
  width = 1080,
  height = 1920,
  pixelRatio = 1,
  hideProgressBar = false,
}) {
  let curW = Math.max(1, Math.round(width));
  let curH = Math.max(1, Math.round(height));
  let curDpr = Math.max(1, pixelRatio || 1);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(curDpr);
  renderer.setSize(curW, curH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;

  const itemCatalog = catalog.items[timeline.item] || catalog.items.caps;
  const surfaceKey = timeline.surface || itemCatalog.surface || "travertine";
  const surfaceCfg = catalog.surfaces[surfaceKey] || catalog.surfaces.travertine;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(surfaceCfg.bgHex);
  scene.fog = new THREE.Fog(surfaceCfg.bgHex, 22, 38);

  // Studio softbox environment reflections
  const envMap = createStudioEnvironment(renderer);
  scene.environment = envMap;
  scene.environmentIntensity = 0.85;

  // Macro overhead studio camera (adapts gracefully to 16:9 TV & 9:16 mobile)
  const camera = new THREE.PerspectiveCamera(34, curW / curH, 0.5, 60);
  const baseCamPos = new THREE.Vector3(0, 17.4, 4.35);
  const baseCamTarget = new THREE.Vector3(0, 0, 0.25);
  function syncCameraFraming(w, h) {
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    if (aspect >= 1.1) {
      baseCamPos.set(0, 14.8, 3.7);
    } else if (aspect < 0.52) {
      baseCamPos.set(0, 18.8, 4.7);
    } else {
      baseCamPos.set(0, 17.4, 4.35);
    }
    camera.position.copy(baseCamPos);
    camera.lookAt(baseCamTarget);
    camera.updateProjectionMatrix();
  }
  syncCameraFraming(curW, curH);

  // Studio 3-point lighting tuned for rich contact shadows & specular separation
  const hemi = new THREE.HemisphereLight(0xf8f3ea, 0x3b3228, 0.26);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.15);
  keyLight.position.set(-6.6, 10.2, 4.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -4.6;
  keyLight.shadow.camera.right = 4.6;
  keyLight.shadow.camera.top = 5.4;
  keyLight.shadow.camera.bottom = -5.4;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.015;
  keyLight.shadow.radius = 2.6;
  keyLight.shadow.autoUpdate = false;
  keyLight.shadow.needsUpdate = true;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.42);
  fillLight.position.set(7.5, 6.0, 4.0);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffe4c4, 0.72);
  rimLight.position.set(0.8, 5.2, -8.2);
  scene.add(rimLight);

  // Procedural PBR textures
  const stoneTex = createStoneTableTextures({
    seed: (timeline.seed || 101) + 11,
    baseHex: surfaceCfg.baseHex,
    veinHex: surfaceCfg.veinHex,
  });
  const microRoughness = createMicroGrainRoughnessMap(256, timeline.seed + 37);
  const contactTex = createContactShadowTexture(128);
  const revealRingTex = createRevealRingTexture(256);

  // Studio stone tabletop
  const tableMat = new THREE.MeshStandardMaterial({
    map: stoneTex.colorMap,
    roughnessMap: stoneTex.roughnessMap,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });
  const tableGeo = new THREE.PlaneGeometry(28, 28);
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.receiveShadow = true;
  scene.add(tableMesh);

  // Build item grid
  const itemDef = getItemDefinition(timeline.item);
  const cols = timeline.cols || itemDef.defaultGrid.cols;
  const rows = timeline.rows || itemDef.defaultGrid.rows;
  const oddIndex = timeline.oddIndex ?? Math.floor((cols * rows) / 2);
  const diffType = timeline.diffType || itemDef.supportedDiffs[0];

  const resources = itemDef.createSharedResources({ microRoughness });
  const rng = mulberry32(timeline.seed || 2026);

  // Scale grid slightly if user chooses denser layouts so everything fits safely in frame
  const spanX = (cols - 1) * itemDef.cellSpacing.x;
  const spanZ = (rows - 1) * itemDef.cellSpacing.z;
  const fitScale = Math.min(1.0, 4.4 / Math.max(1e-4, spanX), 5.6 / Math.max(1e-4, spanZ));

  const boardGroup = new THREE.Group();
  boardGroup.scale.setScalar(fitScale);
  boardGroup.position.set(0, 0, -0.1);
  scene.add(boardGroup);

  // Clone material for odd item so normal items can softly dim during reveal while odd item shines
  const oddClonedMats = resources.materials.map((m) => m.clone());
  const baseOrigColors = resources.materials.map((m) => m.color.clone());
  const baseOrigEnv = resources.materials.map((m) => m.envMapIntensity ?? 1.0);

  const shadowSX = Array.isArray(itemDef.contactShadowScale)
    ? itemDef.contactShadowScale[0]
    : itemDef.contactShadowScale;
  const shadowSZ = Array.isArray(itemDef.contactShadowScale)
    ? itemDef.contactShadowScale[1]
    : itemDef.contactShadowScale;
  const shadowRotY = itemDef.contactShadowRotationY || 0;
  const shadowBaseOpacity = itemDef.contactShadowOpacity ?? 0.7;

  const contactGeo = new THREE.PlaneGeometry(shadowSX, shadowSZ);
  const nodes = [];
  let oddNode = null;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const isOdd = idx === oddIndex;
      const x = (c - (cols - 1) / 2) * itemDef.cellSpacing.x;
      const z = (r - (rows - 1) / 2) * itemDef.cellSpacing.z;

      const obj = itemDef.buildInstance({
        isOdd,
        diffType,
        resources,
        rng,
      });

      if (isOdd) {
        obj.traverse((child) => {
          if (child.isMesh) {
            const matIdx = resources.materials.indexOf(child.material);
            if (matIdx >= 0) child.material = oddClonedMats[matIdx];
          }
        });
      }

      const pivot = new THREE.Group();
      pivot.position.set(x, 0, z);
      pivot.add(obj);
      boardGroup.add(pivot);

      const shadowMat = new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
        opacity: shadowBaseOpacity,
      });
      const contactShadow = new THREE.Mesh(contactGeo, shadowMat);
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.rotation.z = shadowRotY;
      contactShadow.position.set(x, 0.002, z);
      boardGroup.add(contactShadow);

      const node = {
        idx,
        r,
        c,
        isOdd,
        pivot,
        inner: obj,
        baseRotY: obj.rotation.y,
        contactShadow,
        shadowMat,
        settleDelay: (r * 0.045 + c * 0.035),
      };
      nodes.push(node);
      if (isOdd) oddNode = node;
    }
  }

  // Reveal golden spotlight halo on tabletop under odd object
  const revealRingMat = new THREE.MeshBasicMaterial({
    map: revealRingTex,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const revealRingGeo = new THREE.PlaneGeometry(1.42, 1.42);
  const revealRing = new THREE.Mesh(revealRingGeo, revealRingMat);
  revealRing.rotation.x = -Math.PI / 2;
  revealRing.position.set(oddNode.pivot.position.x, 0.005, oddNode.pivot.position.z);
  boardGroup.add(revealRing);

  // Subtle reveal spotlight focused on the lifted odd object
  const revealSpot = new THREE.PointLight(0xffe4a0, 0, 5.5, 2);
  const oddWorldPos = new THREE.Vector3();
  oddNode.pivot.getWorldPosition(oddWorldPos);
  revealSpot.position.set(oddWorldPos.x, 2.3, oddWorldPos.z + 0.5);
  scene.add(revealSpot);

  // Textless minimal recessed brass progress bar integrated cleanly into bottom of tabletop
  const barWidth = 4.3;
  const barZ = 3.88;
  const trackMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(surfaceCfg.track || "#564c40"),
    roughness: 0.72,
    metalness: 0.12,
  });
  const trackMesh = new THREE.Mesh(new THREE.BoxGeometry(barWidth, 0.012, 0.068), trackMat);
  trackMesh.position.set(0, 0.004, barZ);
  trackMesh.receiveShadow = true;
  trackMesh.visible = !hideProgressBar;
  scene.add(trackMesh);

  const fillBarMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#d99e32"),
    emissive: new THREE.Color("#b87c18"),
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.88,
  });
  const fillBarMesh = new THREE.Mesh(new THREE.BoxGeometry(barWidth, 0.018, 0.042), fillBarMat);
  fillBarMesh.position.set(0, 0.011, barZ);
  fillBarMesh.visible = !hideProgressBar;
  scene.add(fillBarMesh);

  // Screen-space 2D UI overlay scene rendered directly into WebGL canvas during reveal
  const uiCanvas = document.createElement("canvas");
  uiCanvas.width = Math.round(curW * curDpr);
  uiCanvas.height = Math.round(curH * curDpr);
  const uiCtx = uiCanvas.getContext("2d");
  uiCtx.setTransform(curDpr, 0, 0, curDpr, 0, 0);

  const uiTex = new THREE.CanvasTexture(uiCanvas);
  uiTex.colorSpace = THREE.SRGBColorSpace;
  uiTex.generateMipmaps = false;
  uiTex.minFilter = THREE.LinearFilter;
  uiTex.magFilter = THREE.LinearFilter;

  const uiScene = new THREE.Scene();
  const uiCamera = new THREE.OrthographicCamera(0, curW, curH, 0, -10, 10);
  const uiGeo = new THREE.PlaneGeometry(width, height);
  const uiMat = new THREE.MeshBasicMaterial({
    map: uiTex,
    transparent: true,
    toneMapped: false,
    depthTest: false,
    depthWrite: false,
  });
  const uiQuad = new THREE.Mesh(uiGeo, uiMat);
  uiQuad.scale.set(curW / width, curH / height, 1);
  uiQuad.position.set(curW / 2, curH / 2, 0);
  uiScene.add(uiQuad);

  const revealLabel = (timeline.revealLabel || "").trim();
  const projVec = new THREE.Vector3();

  function drawRevealCallout(alpha, slidePx) {
    uiCtx.clearRect(0, 0, curW, curH);
    if (!revealLabel || alpha <= 0.002) return;

    oddNode.pivot.updateWorldMatrix(true, false);
    projVec.set(0, 0.2, 0).applyMatrix4(oddNode.pivot.matrixWorld).project(camera);
    const sx = (projVec.x * 0.5 + 0.5) * curW;
    const sy = (-projVec.y * 0.5 + 0.5) * curH;

    const placeAbove = sy > curH * 0.48;
    const offsetDir = placeAbove ? -1 : 1;
    const uiSc = Math.max(0.56, Math.min(1.05, Math.min(curW, curH) / 1080));

    uiCtx.save();
    uiCtx.globalAlpha = alpha;
    let fontSize = Math.round(34 * uiSc);
    uiCtx.font = `800 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
    let textW = uiCtx.measureText(revealLabel).width;
    const maxTextW = Math.min(curW * 0.72, 780 * uiSc);
    while (textW > maxTextW && fontSize > 18) {
      fontSize -= 2;
      uiCtx.font = `800 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
      textW = uiCtx.measureText(revealLabel).width;
    }
    const pillW = Math.min(curW - 64, Math.max(220 * uiSc, textW + 96 * uiSc));
    const pillH = Math.round(78 * uiSc);
    const pillRadius = pillH / 2;

    const pillCx = Math.max(pillW / 2 + 32, Math.min(curW - pillW / 2 - 32, sx));
    const minY = Math.round(96 * uiSc);
    const maxY = Math.round(curH - 96 * uiSc);
    const pillCy = Math.max(
      minY,
      Math.min(maxY, sy + offsetDir * 188 * uiSc + offsetDir * -slidePx * uiSc)
    );
    const pillX = pillCx - pillW / 2;
    const pillY = pillCy - pillH / 2;

    // Leader line from pill edge straight to the highlighted odd object
    const lineStartY = placeAbove ? pillY + pillH : pillY;
    const lineEndY = sy + offsetDir * 78 * uiSc;

    uiCtx.strokeStyle = "#f2b844";
    uiCtx.lineWidth = Math.max(2.5, 4.2 * uiSc);
    uiCtx.lineCap = "round";
    uiCtx.shadowColor = "rgba(0, 0, 0, 0.45)";
    uiCtx.shadowBlur = 10 * uiSc;
    uiCtx.beginPath();
    uiCtx.moveTo(pillCx, lineStartY);
    uiCtx.lineTo(sx, lineEndY);
    uiCtx.stroke();

    // Glowing gold pointer dot at target edge
    uiCtx.fillStyle = "#ffe08a";
    uiCtx.beginPath();
    uiCtx.arc(sx, lineEndY, 7.5 * uiSc, 0, Math.PI * 2);
    uiCtx.fill();
    uiCtx.lineWidth = 2.5 * uiSc;
    uiCtx.strokeStyle = "#181a20";
    uiCtx.stroke();

    // Dark luxury frosted badge pill
    uiCtx.shadowColor = "rgba(15, 18, 26, 0.42)";
    uiCtx.shadowBlur = 24 * uiSc;
    uiCtx.shadowOffsetY = 8 * uiSc;
    uiCtx.fillStyle = "rgba(22, 24, 30, 0.92)";
    uiCtx.beginPath();
    uiCtx.roundRect(pillX, pillY, pillW, pillH, pillRadius);
    uiCtx.fill();

    // Gold border trim
    uiCtx.shadowBlur = 0;
    uiCtx.shadowOffsetY = 0;
    uiCtx.lineWidth = Math.max(2, 2.8 * uiSc);
    uiCtx.strokeStyle = "#e8ad38";
    uiCtx.stroke();

    // Gold accent indicator dot inside pill
    const dotX = pillX + 36 * uiSc;
    uiCtx.fillStyle = "#f2b844";
    uiCtx.beginPath();
    uiCtx.arc(dotX, pillCy, 8 * uiSc, 0, Math.PI * 2);
    uiCtx.fill();

    // Crisp white label text
    uiCtx.fillStyle = "#f8f6f0";
    uiCtx.textBaseline = "middle";
    uiCtx.textAlign = "left";
    uiCtx.fillText(revealLabel, dotX + 22 * uiSc, pillCy + 1);
    uiCtx.restore();
  }

  function resize(nextW, nextH, nextDpr = 1) {
    curW = Math.max(1, Math.round(nextW));
    curH = Math.max(1, Math.round(nextH));
    curDpr = Math.max(1, nextDpr || 1);
    renderer.setPixelRatio(curDpr);
    renderer.setSize(curW, curH, false);
    syncCameraFraming(curW, curH);

    uiCanvas.width = Math.round(curW * curDpr);
    uiCanvas.height = Math.round(curH * curDpr);
    uiCtx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
    uiCamera.right = curW;
    uiCamera.top = curH;
    uiCamera.updateProjectionMatrix();
    uiQuad.scale.set(curW / width, curH / height, 1);
    uiQuad.position.set(curW / 2, curH / 2, 0);
  }

  const settleEnd = timeline.settleEnd ?? 0.65;
  const revealStart = timeline.revealStart ?? 11.2;
  const revealHoldEnd = timeline.revealHoldEnd ?? 13.35;
  const duration = timeline.duration ?? 14.0;

  let prevShadowActive = true;

  function renderAt(t) {
    const clamped = Math.max(0, Math.min(duration, t));

    // Gentle imperceptible camera breathing (keeps frame steady yet pixel-alive)
    const phase = (clamped / duration) * Math.PI * 2;
    camera.position.set(
      baseCamPos.x + Math.sin(phase) * 0.045,
      baseCamPos.y + Math.cos(phase * 2) * 0.025,
      baseCamPos.z + Math.sin(phase * 0.5) * 0.03
    );
    camera.lookAt(baseCamTarget);

    // Subtle softbox key light shimmer
    keyLight.position.x = -6.6 + Math.sin(phase) * 0.22;

    // Reveal envelope (smoothly rises at revealStart, settles back cleanly by duration)
    let revealAmt = 0;
    if (clamped >= revealStart && clamped < revealHoldEnd) {
      revealAmt = easeOutCubic((clamped - revealStart) / 0.58);
    } else if (clamped >= revealHoldEnd) {
      revealAmt = 1 - easeInOutCubic((clamped - revealHoldEnd) / Math.max(0.05, duration - revealHoldEnd));
    }

    // Update shadows only while geometry moves (settle + reveal) for fast rendering
    const movingNow = clamped <= settleEnd + 0.08 || revealAmt > 0.001;
    if (movingNow || prevShadowActive) {
      keyLight.shadow.needsUpdate = true;
      prevShadowActive = movingNow;
    }

    // Dim normal items gently during reveal so odd item pops unmistakably
    const dimFactor = 1.0 - 0.36 * revealAmt;
    for (let i = 0; i < resources.materials.length; i++) {
      resources.materials[i].color.copy(baseOrigColors[i]).multiplyScalar(dimFactor);
      resources.materials[i].envMapIntensity = baseOrigEnv[i] * (1.0 - 0.35 * revealAmt);
    }

    for (const node of nodes) {
      // Gentle initial tactile drop-in settle (all objects already visible at t = 0)
      const localSettle = Math.max(0, Math.min(1, (clamped - node.settleDelay) / 0.36));
      const settleEase = easeOutCubic(localSettle);
      const dropY = (1 - settleEase) * 0.14;

      if (node.isOdd) {
        const liftY = revealAmt * itemDef.revealLift;
        node.pivot.position.y = dropY + liftY;
        node.pivot.rotation.x = revealAmt * itemDef.revealTiltX;
        const spinT = Math.max(0, clamped - revealStart);
        const spinAmt = itemDef.revealSpin ?? 0.4;
        node.inner.rotation.y = node.baseRotY + revealAmt * (spinAmt + spinT * (spinAmt * 0.85));
        node.shadowMat.opacity = shadowBaseOpacity * (1 - 0.55 * revealAmt) * (0.6 + 0.4 * settleEase);
        node.contactShadow.scale.setScalar(1 + 0.25 * revealAmt);
      } else {
        node.pivot.position.y = dropY;
        node.shadowMat.opacity = shadowBaseOpacity * (0.6 + 0.4 * settleEase);
      }
    }

    // Reveal halo & spotlight (subtle warm accent without washing out cap color)
    revealRingMat.opacity = revealAmt * 0.92;
    revealRing.scale.setScalar(0.86 + 0.18 * revealAmt);
    revealSpot.intensity = revealAmt * 3.2;

    // Textless recessed progress bar (depletes cleanly during search window)
    let barFrac = 1.0;
    if (clamped < settleEnd) {
      barFrac = 1.0;
    } else if (clamped <= revealStart) {
      barFrac = 1.0 - (clamped - settleEnd) / Math.max(0.01, revealStart - settleEnd);
    } else if (clamped < revealHoldEnd) {
      barFrac = 0.0;
    } else {
      barFrac = easeInOutCubic((clamped - revealHoldEnd) / Math.max(0.05, duration - revealHoldEnd));
    }
    const clampedFrac = Math.max(0.002, Math.min(1.0, barFrac));
    fillBarMesh.scale.x = clampedFrac;
    fillBarMesh.position.x = -barWidth * (1 - clampedFrac) * 0.5;
    fillBarMat.emissiveIntensity = 0.28 + 0.25 * (1 - clampedFrac);

    renderer.clear();
    renderer.render(scene, camera);

    if (revealAmt > 0.002 && revealLabel) {
      const uiAlpha = easeOutCubic(Math.min(1, revealAmt * 1.35));
      const slidePx = (1 - uiAlpha) * 26;
      drawRevealCallout(uiAlpha, slidePx);
      uiTex.needsUpdate = true;
      renderer.clearDepth();
      renderer.render(uiScene, uiCamera);
    }
  }

  function dispose() {
    resources.dispose();
    oddClonedMats.forEach((m) => m.dispose());
    tableGeo.dispose();
    tableMat.dispose();
    contactGeo.dispose();
    nodes.forEach((n) => n.shadowMat.dispose());
    revealRingGeo.dispose();
    revealRingMat.dispose();
    trackMesh.geometry.dispose();
    trackMat.dispose();
    fillBarMesh.geometry.dispose();
    fillBarMat.dispose();
    uiGeo.dispose();
    uiMat.dispose();
    uiTex.dispose();
    stoneTex.colorMap.dispose();
    stoneTex.roughnessMap.dispose();
    stoneTex.bumpMap.dispose();
    microRoughness.dispose();
    contactTex.dispose();
    revealRingTex.dispose();
    envMap.dispose();
    renderer.dispose();
  }

  return { renderAt, resize, dispose };
}
