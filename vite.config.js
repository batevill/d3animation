import { defineConfig } from "vite";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const UZ_VOICE_POOL = [
  { id: "01_madina_tabiiy", label: "Madina (Tabiiy)" },
  { id: "02_madina_yosh", label: "Madina (Yosh, quvnoq)" },
  { id: "03_madina_osmir", label: "Madina (Oʻsmir, shodon)" },
  { id: "04_madina_mayin_sekin", label: "Madina (Mayin, sokin)" },
  { id: "05_madina_quvnoq_tez", label: "Madina (Quvnoq, chaqqon)" },
  { id: "06_sardor_tabiiy", label: "Sardor (Tabiiy)" },
  { id: "07_sardor_yosh", label: "Sardor (Yosh, jonli)" },
  { id: "08_sardor_osmir", label: "Sardor (Oʻsmir, shodon)" },
  { id: "09_sardor_shodon_tez", label: "Sardor (Chaqqon, tez)" },
];

function attachCountingMiddleware(middlewares) {
  // Serve /counting-media/voices/<vid>/<n>.mp3 from vois/uz/, and phrases/ & out/ from counting-train
  middlewares.use("/counting-media", (req, res) => {
    const cleanRel = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
    let target;
    let allowedRoot;
    if (cleanRel.startsWith("voices/")) {
      allowedRoot = path.resolve("vois/uz");
      target = path.resolve(allowedRoot, cleanRel.slice("voices/".length));
    } else {
      allowedRoot = path.resolve("projects/counting-train");
      target = path.resolve(allowedRoot, cleanRel);
    }
    if (!target.startsWith(allowedRoot) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    res.setHeader("Content-Type", target.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(target).pipe(res);
  });

  // Fast endpoint returning 9 UZ voices + 1 synthesized intro MP3
  middlewares.use("/api/counting-intro", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const fromNum = parseInt(url.searchParams.get("from") ?? "0", 10);
    const toNum = parseInt(url.searchParams.get("to") ?? "5", 10);
    const voice = (url.searchParams.get("voice") || "random").replace(/[^a-zA-Z0-9_]/g, "");

    if (Number.isNaN(fromNum) || Number.isNaN(toNum) || Math.abs(toNum - fromNum) > 200) {
      res.statusCode = 400;
      res.end("Invalid range");
      return;
    }

    const scriptPath = path.resolve("projects/counting-train/scripts/make_intro.py");
    const proc = spawn("python3", [scriptPath, "--mode", "intro", "--from", String(fromNum), "--to", String(toNum), "--voice", voice]);
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => {
      if (code !== 0) {
        res.statusCode = 500;
        res.end(stderr || "Intro generation failed");
        return;
      }
      const meta = JSON.parse(stdout.trim());
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ...meta, voices: UZ_VOICE_POOL }));
    });
  });

  // Fallback for numbers outside 0..99 (negative or >= 100)
  middlewares.use("/api/counting-word", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const num = parseInt(url.searchParams.get("num") ?? "0", 10);
    const voice = (url.searchParams.get("voice") || "random").replace(/[^a-zA-Z0-9_]/g, "");
    const scriptPath = path.resolve("projects/counting-train/scripts/make_intro.py");
    const proc = spawn("python3", [scriptPath, "--mode", "word", "--num", String(num), "--voice", voice]);
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => {
      if (code !== 0) {
        res.statusCode = 500;
        res.end(stderr || "Word generation failed");
        return;
      }
      res.setHeader("Content-Type", "application/json");
      res.end(stdout.trim());
    });
  });
}

function countingGeneratorPlugin() {
  return {
    name: "counting-generator-api",
    configureServer(server) {
      attachCountingMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachCountingMiddleware(server.middlewares);
    },
  };
}

function getProjectInputs() {
  const inputs = { hub: path.resolve("index.html") };
  const projectsRoot = path.resolve("projects");
  if (fs.existsSync(projectsRoot)) {
    for (const dir of fs.readdirSync(projectsRoot)) {
      for (const page of ["index.html", "player.html"]) {
        const htmlPath = path.join(projectsRoot, dir, page);
        if (fs.existsSync(htmlPath)) {
          inputs[`${dir}_${page.replace(".html", "")}`] = htmlPath;
        }
      }
    }
  }
  return inputs;
}

export default defineConfig({
  plugins: [countingGeneratorPlugin()],
  server: {
    watch: {
      ignored: ["**/out/**", "**/assets/**", "**/vois/**", "**/phrases/**"],
    },
  },
  build: {
    rollupOptions: {
      input: getProjectInputs(),
    },
  },
});
