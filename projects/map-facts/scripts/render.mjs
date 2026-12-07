import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");

await exportShortsVideo({
  entryUrlPath: "projects/map-facts/index.html",
  outVideoPath: path.join(rootDir, "videos", "facts", "uzbekistan_facts.mp4"),
  outAudioPath: path.join(projectDir, "out", "audio.wav"),
  port: 5181,
  webgl: false,
});

