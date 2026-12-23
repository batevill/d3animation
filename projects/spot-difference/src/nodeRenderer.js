import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadImage } from "@napi-rs/canvas";
import { renderSpotFrame } from "./spotScene.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");

const defaultA = path.join(projectDir, "out", "frame_a.png");
const defaultB = path.join(projectDir, "out", "frame_b.png");
const preloadedA = fs.existsSync(defaultA) ? await loadImage(defaultA) : null;
const preloadedB = fs.existsSync(defaultB) ? await loadImage(defaultB) : null;

export function renderSpotNodeFrame(ctx, t, timeline) {
  renderSpotFrame(ctx, t, {
    ...timeline,
    _imgA: preloadedA,
    _imgB: preloadedB,
  });
}
