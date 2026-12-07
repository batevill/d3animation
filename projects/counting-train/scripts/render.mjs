import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");
const rootDir = path.resolve(projectDir, "..", "..");

// Parse CLI args: supports `node render.mjs 0 5 [en|uz]` or `--from 0 --to 5 --lang en --voice random`
const argv = process.argv.slice(2);
let fromNum = "0";
let toNum = "5";
let lang = "uz";
let voice = "random";
let speed = "0.84";
let gap = "0.55";
let minBeat = "1.40";

const positional = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--from" && argv[i + 1] !== undefined) {
    fromNum = argv[++i];
  } else if (argv[i] === "--to" && argv[i + 1] !== undefined) {
    toNum = argv[++i];
  } else if (argv[i] === "--lang" && argv[i + 1] !== undefined) {
    lang = argv[++i] === "en" ? "en" : "uz";
  } else if (argv[i] === "--voice" && argv[i + 1] !== undefined) {
    voice = argv[++i];
  } else if (argv[i] === "--speed" && argv[i + 1] !== undefined) {
    speed = argv[++i];
  } else if (argv[i] === "--gap" && argv[i + 1] !== undefined) {
    gap = argv[++i];
  } else if (argv[i] === "--min-beat" && argv[i + 1] !== undefined) {
    minBeat = argv[++i];
  } else if (!argv[i].startsWith("--")) {
    positional.push(argv[i]);
  }
}
if (positional.length >= 2) {
  fromNum = positional[0];
  toNum = positional[1];
}
if (positional.length >= 3) {
  if (positional[2] === "uz" || positional[2] === "en") {
    lang = positional[2];
  } else {
    voice = positional[2];
  }
}
if (positional.length >= 4) {
  if (positional[3] === "uz" || positional[3] === "en") {
    lang = positional[3];
  } else {
    voice = positional[3];
  }
}

console.log(`Generating ${lang.toUpperCase()} counting Short: ${fromNum} -> ${toNum} (voice=${voice}, speed=${speed}, gap=${gap}s, minBeat=${minBeat}s)`);
const audioScript = path.join(__dirname, "build_audio.py");
const audioRes = spawnSync(
  "python3",
  [audioScript, "--from", String(fromNum), "--to", String(toNum), "--lang", lang, "--voice", voice, "--speed", speed, "--gap", gap, "--min-beat", minBeat],
  { stdio: "inherit" }
);
if (audioRes.status !== 0) {
  process.exit(audioRes.status ?? 1);
}

const outVideoPath = path.join(rootDir, "videos", "numbers", lang, `count_${fromNum}_${toNum}.mp4`);
const outAudioPath = path.join(projectDir, "out", "audio.wav");

await exportShortsVideo({
  entryUrlPath: "projects/counting-train/player.html",
  outVideoPath,
  outAudioPath,
  port: 5184,
  webgl: false,
});

