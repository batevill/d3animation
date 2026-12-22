import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";
import { publishVideo } from "../../../bot/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");
const outVideoPath = path.join(rootDir, "videos", "facts", "uzbekistan_facts.mp4");
const timelinePath = path.join(projectDir, "assets", "timeline.json");

await exportShortsVideo({
  entryUrlPath: "projects/map-facts/index.html",
  outVideoPath,
  outAudioPath: path.join(projectDir, "out", "audio.wav"),
  port: 5181,
  webgl: false,
});

const timeline = fs.existsSync(timelinePath)
  ? JSON.parse(fs.readFileSync(timelinePath, "utf8"))
  : null;
await publishVideo({
  project: "map-facts",
  lang: "en",
  videoPath: outVideoPath,
  timeline,
});

