import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");

await exportShortsVideo({
  entryUrlPath: "projects/road-rules/index.html",
  outVideoPath: path.join(rootDir, "videos", "auto", "traffic.mp4"),
  outAudioPath: path.join(projectDir, "out", "audio.wav"),
  port: 5182,
  webgl: false,
});

