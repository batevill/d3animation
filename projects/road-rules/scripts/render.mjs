import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");

await exportShortsVideo({
  entryUrlPath: "projects/road-rules/index.html",
  outVideoPath: path.join(projectDir, "out", "traffic_en.mp4"),
  outAudioPath: path.join(projectDir, "out", "audio.wav"),
  port: 5182,
  webgl: false,
});

