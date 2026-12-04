import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exportShortsVideo } from "../../../shared/exportVideo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, "..");

// Parse CLI args: supports `node render.mjs 0 5` or `--from 0 --to 5 --voice random`
const argv = process.argv.slice(2);
let fromNum = "0";
let toNum = "5";
let voice = "random";

const positional = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--from" && argv[i + 1] !== undefined) {
    fromNum = argv[++i];
  } else if (argv[i] === "--to" && argv[i + 1] !== undefined) {
    toNum = argv[++i];
  } else if (argv[i] === "--voice" && argv[i + 1] !== undefined) {
    voice = argv[++i];
  } else if (!argv[i].startsWith("--")) {
    positional.push(argv[i]);
  }
}
if (positional.length >= 2) {
  fromNum = positional[0];
  toNum = positional[1];
}
if (positional.length >= 3) {
  voice = positional[2];
}

console.log(`Generating Uzbek counting Short: ${fromNum} -> ${toNum} (voice=${voice})`);
const audioScript = path.join(__dirname, "build_audio.py");
const audioRes = spawnSync("python3", [audioScript, "--from", String(fromNum), "--to", String(toNum), "--voice", voice], {
  stdio: "inherit",
});
if (audioRes.status !== 0) {
  process.exit(audioRes.status ?? 1);
}

const outVideoPath = path.join(projectDir, "out", `count_${fromNum}_${toNum}.mp4`);
const outAudioPath = path.join(projectDir, "out", "audio.wav");

await exportShortsVideo({
  entryUrlPath: "projects/counting-train/player.html",
  outVideoPath,
  outAudioPath,
  port: 5184,
  webgl: false,
});

