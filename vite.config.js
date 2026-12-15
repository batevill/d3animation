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

const EN_VOICE_POOL = [
  { id: "01_teen_girl_ana_us_warm", label: "Ana (US Teen Girl)" },
  { id: "02_teen_girl_maisie_uk_sweet", label: "Maisie (UK Teen Girl)" },
  { id: "03_teen_girl_ava_us_cheerful", label: "Ava (US Cheerful)" },
  { id: "04_teen_girl_emma_us_clear", label: "Emma (US Clear)" },
  { id: "05_teen_boy_brian_us_chill", label: "Brian (US Teen Boy)" },
  { id: "06_teen_boy_andrew_us_friendly", label: "Andrew (US Friendly)" },
  { id: "07_teen_boy_ryan_uk_energetic", label: "Ryan (UK Teen Boy)" },
];

function attachCountingMiddleware(middlewares) {
  // Serve /counting-media/voices/<lang>/<vid>/<n>.mp3 from vois/<lang>/, and phrases/ & out/ from counting-train
  middlewares.use("/counting-media", (req, res) => {
    const cleanRel = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
    let target;
    let allowedRoot;
    if (cleanRel.startsWith("voices/en/")) {
      allowedRoot = path.resolve("vois/en");
      target = path.resolve(allowedRoot, cleanRel.slice("voices/en/".length));
    } else if (cleanRel.startsWith("voices/uz/")) {
      allowedRoot = path.resolve("vois/uz");
      target = path.resolve(allowedRoot, cleanRel.slice("voices/uz/".length));
    } else if (cleanRel.startsWith("voices/")) {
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

  // Fast endpoint returning UZ or EN voices + 1 synthesized intro MP3
  middlewares.use("/api/counting-intro", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const fromNum = parseInt(url.searchParams.get("from") ?? "0", 10);
    const toNum = parseInt(url.searchParams.get("to") ?? "5", 10);
    const stepRaw = parseInt(url.searchParams.get("step") ?? "1", 10);
    const stepMag = Number.isNaN(stepRaw) || stepRaw === 0 ? 1 : Math.abs(stepRaw);
    const voice = (url.searchParams.get("voice") || "random").replace(/[^a-zA-Z0-9_]/g, "");
    const lang = url.searchParams.get("lang") === "en" ? "en" : "uz";

    const dir = toNum >= fromNum ? 1 : -1;
    const step = dir * stepMag;
    const itemCount = Math.floor(Math.abs(toNum - fromNum) / stepMag) + 1;
    if (Number.isNaN(fromNum) || Number.isNaN(toNum) || itemCount > 1001) {
      res.statusCode = 400;
      res.end("Invalid range");
      return;
    }

    const scriptPath = path.resolve("projects/counting-train/scripts/make_intro.py");
    const proc = spawn("python3", [scriptPath, "--mode", "intro", "--from", String(fromNum), "--to", String(toNum), "--step", String(stepMag), "--voice", voice, "--lang", lang]);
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
      const pool = lang === "en" ? EN_VOICE_POOL : UZ_VOICE_POOL;
      const banked = [];
      for (let n = fromNum; dir > 0 ? n <= toNum : n >= toNum; n += step) {
        if (pool.every((v) => fs.existsSync(path.resolve("vois", lang, v.id, `${n}.mp3`)))) {
          banked.push(n);
        }
      }
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ...meta, lang, step: stepMag, banked, voices: pool }));
    });
  });

  // Fallback for numbers outside 0..99 (negative or >= 100)
  middlewares.use("/api/counting-word", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const num = parseInt(url.searchParams.get("num") ?? "0", 10);
    const voice = (url.searchParams.get("voice") || "random").replace(/[^a-zA-Z0-9_]/g, "");
    const lang = url.searchParams.get("lang") === "en" ? "en" : "uz";
    const scriptPath = path.resolve("projects/counting-train/scripts/make_intro.py");
    const proc = spawn("python3", [scriptPath, "--mode", "word", "--num", String(num), "--voice", voice, "--lang", lang]);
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

function attachQuizMiddleware(middlewares) {
  middlewares.use("/quiz-media", (req, res) => {
    const cleanRel = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
    const allowedRoot = path.resolve("projects/kids-quiz");
    const target = path.resolve(allowedRoot, cleanRel);
    if (!target.startsWith(allowedRoot) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    res.setHeader("Content-Type", target.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(target).pipe(res);
  });

  middlewares.use("/api/quiz-build", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const rawTopic = url.searchParams.get("topic") || "colors";
    const topic = ["animals", "fruits"].includes(rawTopic) ? rawTopic : "colors";
    const lang = url.searchParams.get("lang") === "en" ? "en" : "uz";
    const maxCount = topic === "animals" ? 34 : topic === "fruits" ? 32 : 10;
    const defaultCount = topic === "animals" ? 5 : 4;
    const countRaw = parseInt(url.searchParams.get("count") ?? String(defaultCount), 10);
    const count = Number.isNaN(countRaw) ? defaultCount : Math.max(1, Math.min(maxCount, countRaw));
    const poolRaw = url.searchParams.get("pool") || (topic === "colors" ? "core" : "all");
    const allowedPools =
      topic === "animals"
        ? ["all", "wonder", "farm", "wild", "water", "critters"]
        : topic === "fruits"
          ? ["all", "classic", "orchard", "berries", "citrus", "tropical"]
          : ["core", "primary", "full"];
    const pool = allowedPools.includes(poolRaw) ? poolRaw : allowedPools[0];
    const sceneRaw = url.searchParams.get("scene") || "random";
    const allowedScenes = ["random", "lake_fishing", "mountain_river", "waterfall_valley", "rainbow_pond", "sunset_valley"];
    const scene = allowedScenes.includes(sceneRaw) ? sceneRaw : "random";
    const fixedObjects = url.searchParams.get("fixedObjects") === "1";
    const seedParam = url.searchParams.get("seed");
    const animalsParam = (url.searchParams.get("animals") || "").replace(/[^a-zA-Z_,]/g, "");
    const colorsParam = (url.searchParams.get("colors") || "").replace(/[^a-zA-Z_,]/g, "");
    const fruitsParam = (url.searchParams.get("fruits") || "").replace(/[^a-zA-Z_,]/g, "");

    const scriptPath = path.resolve("projects/kids-quiz/scripts/build_audio.py");
    const args = [scriptPath, "--topic", topic, "--lang", lang, "--count", String(count), "--pool", pool, "--scene", scene];
    if (seedParam && /^\d+$/.test(seedParam)) {
      args.push("--seed", seedParam);
    }
    if (topic === "animals" && animalsParam) {
      args.push("--animals", animalsParam);
    }
    if (topic === "colors" && colorsParam) {
      args.push("--colors", colorsParam);
    }
    if (topic === "fruits" && fruitsParam) {
      args.push("--fruits", fruitsParam);
    }
    if (fixedObjects) {
      args.push("--fixed-objects");
    }

    const proc = spawn("python3", args);
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => {
      if (code !== 0) {
        res.statusCode = 500;
        res.end(stderr || "Quiz audio generation failed");
        return;
      }
      const timelinePath = path.resolve("projects/kids-quiz/assets/timeline.json");
      const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify({ timeline, audioUrl: "/quiz-media/assets/audio.mp3" }));
    });
  });
}

function countingGeneratorPlugin() {
  return {
    name: "counting-generator-api",
    configureServer(server) {
      attachCountingMiddleware(server.middlewares);
      attachQuizMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachCountingMiddleware(server.middlewares);
      attachQuizMiddleware(server.middlewares);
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
      ignored: ["**/out/**", "**/assets/**", "**/vois/**", "**/phrases/**", "**/voicebank/**"],
    },
  },
  build: {
    rollupOptions: {
      input: getProjectInputs(),
    },
  },
});
