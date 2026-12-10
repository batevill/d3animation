import { exportNodeCanvasVideo as exportSharedNodeCanvasVideo } from "../../../shared/exportNodeCanvas.mjs";

const COUNTING_RENDERER_URL = new URL("../src/drawWorld.js", import.meta.url).href;

/**
 * Headless Chrome-free counting-train video exporter delegating to shared/exportNodeCanvas.mjs.
 */
export async function exportNodeCanvasVideo(options) {
  return exportSharedNodeCanvasVideo({
    ...options,
    rendererPath: COUNTING_RENDERER_URL,
    exportName: "renderCountingFrame",
  });
}
