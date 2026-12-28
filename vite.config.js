import { defineConfig } from "vite";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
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
    if (req.headers["x-quiz-player"] !== "1") {
      res.statusCode = 403;
      res.end("Direct media download disabled");
      return;
    }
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
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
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

const WEB_SESSION_TTL_MS = 2 * 60 * 60 * 1000;

function streamProtectedMediaFile(res, filePath) {
  res.setHeader("Content-Type", filePath.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("X-Content-Type-Options", "nosniff");
  fs.createReadStream(filePath).pipe(res);
}

function createWebAudioSessionStore(sessionsRoot) {
  const sessions = new Map();

  function prune() {
    const now = Date.now();
    for (const [sid, meta] of sessions.entries()) {
      if (now - meta.createdAt > WEB_SESSION_TTL_MS) {
        sessions.delete(sid);
        fs.rmSync(meta.dir, { recursive: true, force: true });
      }
    }
    if (!fs.existsSync(sessionsRoot)) return;
    for (const name of fs.readdirSync(sessionsRoot)) {
      const dirPath = path.join(sessionsRoot, name);
      try {
        const stat = fs.statSync(dirPath);
        if (stat.isDirectory() && now - stat.mtimeMs > WEB_SESSION_TTL_MS) {
          fs.rmSync(dirPath, { recursive: true, force: true });
        }
      } catch {
        // ignore concurrent unlink
      }
    }
  }

  function allocate() {
    prune();
    const sid = crypto.randomUUID().replace(/-/g, "");
    const token = crypto.randomBytes(16).toString("hex");
    const dir = path.join(sessionsRoot, sid);
    fs.mkdirSync(dir, { recursive: true });
    return {
      sid,
      token,
      dir,
      timelinePath: path.join(dir, "timeline.json"),
      mp3Path: path.join(dir, "audio.mp3"),
    };
  }

  function register(session) {
    sessions.set(session.sid, {
      dir: session.dir,
      mp3Path: session.mp3Path,
      token: session.token,
      createdAt: Date.now(),
    });
  }

  function handleAudioRequest(req, res) {
    if (req.headers["x-quiz-player"] !== "1") {
      res.statusCode = 403;
      res.end("Direct download disabled");
      return;
    }
    const url = new URL(req.url || "", "http://localhost");
    const sid = (url.searchParams.get("sid") || "").replace(/[^a-f0-9]/gi, "");
    const token = url.searchParams.get("token") || "";
    const meta = sessions.get(sid);
    if (!meta || meta.token !== token || !fs.existsSync(meta.mp3Path)) {
      res.statusCode = 404;
      res.end("Session audio not found or expired");
      return;
    }
    streamProtectedMediaFile(res, meta.mp3Path);
  }

  return { allocate, register, handleAudioRequest };
}

function attachQuizMiddleware(middlewares) {
  const store = createWebAudioSessionStore(path.resolve("projects/kids-quiz/out/web_sessions"));

  middlewares.use("/api/quiz-audio", (req, res) => store.handleAudioRequest(req, res));

  middlewares.use("/quiz-media", (req, res) => {
    if (req.headers["x-quiz-player"] !== "1") {
      res.statusCode = 403;
      res.end("Direct media download disabled");
      return;
    }
    const cleanRel = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
    if (cleanRel.startsWith("out/") || cleanRel.startsWith("voicebank/")) {
      res.statusCode = 403;
      res.end("Forbidden");
      return;
    }
    const allowedRoot = path.resolve("projects/kids-quiz");
    const target = path.resolve(allowedRoot, cleanRel);
    if (!target.startsWith(allowedRoot) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    streamProtectedMediaFile(res, target);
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

    const session = store.allocate();

    const scriptPath = path.resolve("projects/kids-quiz/scripts/build_audio.py");
    const args = [
      scriptPath,
      "--topic", topic,
      "--lang", lang,
      "--count", String(count),
      "--pool", pool,
      "--scene", scene,
      "--web-only",
      "--timeline-out", session.timelinePath,
      "--mp3-out", session.mp3Path,
    ];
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
      if (code !== 0 || !fs.existsSync(session.timelinePath) || !fs.existsSync(session.mp3Path)) {
        fs.rmSync(session.dir, { recursive: true, force: true });
        res.statusCode = 500;
        res.end(stderr || "Quiz audio generation failed");
        return;
      }
      store.register(session);
      const timeline = JSON.parse(fs.readFileSync(session.timelinePath, "utf8"));
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(
        JSON.stringify({
          sessionId: session.sid,
          timeline,
          audioUrl: `/api/quiz-audio?sid=${session.sid}&token=${session.token}`,
        })
      );
    });
  });
}

function attachWorldCountriesMiddleware(middlewares) {
  const store = createWebAudioSessionStore(path.resolve("projects/world-countries/out/web_sessions"));

  middlewares.use("/api/country-audio", (req, res) => store.handleAudioRequest(req, res));

  middlewares.use("/api/country-build", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const lang = url.searchParams.get("lang") === "en" ? "en" : "uz";
    const rawCountry = (url.searchParams.get("country") || "").replace(/[\r\n\0]/g, "").trim().slice(0, 64);
    const countryArg =
      !rawCountry || rawCountry.toLowerCase() === "random"
        ? String(Math.floor(Math.random() * 195) + 1)
        : rawCountry;

    const session = store.allocate();
    const scriptPath = path.resolve("projects/world-countries/scripts/build_audio.py");
    const args = [
      scriptPath,
      "--lang", lang,
      "--country", countryArg,
      "--web-only",
      "--timeline-out", session.timelinePath,
      "--mp3-out", session.mp3Path,
    ];

    const proc = spawn("python3", args);
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => {
      if (code !== 0 || !fs.existsSync(session.timelinePath) || !fs.existsSync(session.mp3Path)) {
        fs.rmSync(session.dir, { recursive: true, force: true });
        res.statusCode = 500;
        res.end(stderr || "Country audio generation failed");
        return;
      }
      store.register(session);
      const timeline = JSON.parse(fs.readFileSync(session.timelinePath, "utf8"));
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(
        JSON.stringify({
          sessionId: session.sid,
          timeline,
          audioUrl: `/api/country-audio?sid=${session.sid}&token=${session.token}`,
        })
      );
    });
  });
}

function attachMathMiddleware(middlewares) {
  const store = createWebAudioSessionStore(path.resolve("projects/math-quiz/out/web_sessions"));

  middlewares.use("/api/math-audio", (req, res) => store.handleAudioRequest(req, res));

  middlewares.use("/api/math-build", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const mode = url.searchParams.get("mode") === "long" ? "long" : "short";
    const aspectRaw = (url.searchParams.get("aspect") || "9:16").trim();
    const aspect = ["16:9", "16x9", "horizontal", "h"].includes(aspectRaw.toLowerCase()) ? "16:9" : "9:16";
    const ops = (url.searchParams.get("ops") || "mixed").replace(/[^a-zA-Z,+]/g, "");
    const levelRaw = url.searchParams.get("level") || "medium";
    const level = ["easy", "medium", "hard"].includes(levelRaw) ? levelRaw : "medium";
    const choicesCount = url.searchParams.get("choicesCount") === "4" ? "4" : "3";
    const lang = url.searchParams.get("lang") === "en" ? "en" : "uz";
    const minDurRaw = parseFloat(url.searchParams.get("minDuration") || "180");
    const minDur = Number.isFinite(minDurRaw) ? Math.max(20, Math.min(600, minDurRaw)) : 180;
    const readOptions = url.searchParams.get("readOptions") === "1";
    const seedParam = url.searchParams.get("seed");

    const session = store.allocate();
    const scriptPath = path.resolve("projects/math-quiz/scripts/build_audio.py");
    const args = [
      scriptPath,
      "--mode", mode,
      "--aspect", aspect,
      "--ops", ops || "mixed",
      "--level", level,
      "--choices-count", choicesCount,
      "--min-duration", String(minDur),
      "--lang", lang,
      "--web-only",
      "--timeline-out", session.timelinePath,
      "--mp3-out", session.mp3Path,
    ];
    if (readOptions) args.push("--read-options");
    if (seedParam && /^\d+$/.test(seedParam)) args.push("--seed", seedParam);

    const proc = spawn("python3", args);
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => {
      if (code !== 0 || !fs.existsSync(session.timelinePath) || !fs.existsSync(session.mp3Path)) {
        fs.rmSync(session.dir, { recursive: true, force: true });
        res.statusCode = 500;
        res.end(stderr || "Math audio generation failed");
        return;
      }
      store.register(session);
      const timeline = JSON.parse(fs.readFileSync(session.timelinePath, "utf8"));
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(
        JSON.stringify({
          sessionId: session.sid,
          timeline,
          audioUrl: `/api/math-audio?sid=${session.sid}&token=${session.token}`,
        })
      );
    });
  });
}

function attachStaticMp3DownloadGuard(middlewares) {
  middlewares.use((req, res, next) => {
    const parsedUrl = new URL(req.url || "", "http://localhost");
    const reqPath = parsedUrl.pathname.toLowerCase();
    // Vite dev mode transforms `import audioUrl from ".../audio.mp3?url"` into a JS module
    // request with `?import` (`export default "..."`), which does not return raw audio bytes.
    if (
      reqPath.endsWith(".mp3") &&
      !parsedUrl.searchParams.has("import") &&
      req.headers["x-quiz-player"] !== "1"
    ) {
      res.statusCode = 403;
      res.end("Direct audio download disabled");
      return;
    }
    next();
  });
}

function attachSpotMiddleware(middlewares) {
  const store = createWebAudioSessionStore(path.resolve("projects/spot-difference/out/web_sessions"));

  middlewares.use("/api/spot-audio", (req, res) => store.handleAudioRequest(req, res));

  middlewares.use("/api/spot-frame", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const sid = (url.searchParams.get("sid") || "").replace(/[^a-f0-9]/gi, "");
    const which = url.searchParams.get("which") === "b" ? "frame_b.png" : "frame_a.png";
    const file = path.resolve("projects/spot-difference/out/web_sessions", sid, which);
    if (!fs.existsSync(file)) {
      res.statusCode = 404;
      res.end("Frame not found");
      return;
    }
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(file).pipe(res);
  });

  middlewares.use("/api/spot-build", (req, res) => {
    const url = new URL(req.url || "", "http://localhost");
    const scene = (url.searchParams.get("scene") || "random").replace(/[^a-zA-Z0-9_-]/g, "");
    const lang = url.searchParams.get("lang") === "en" ? "en" : "uz";
    const seedParam = url.searchParams.get("seed");

    const session = store.allocate();
    const args = [
      path.resolve("projects/spot-difference/scripts/web_build.mjs"),
      "--scene", scene,
      "--lang", lang,
      "--out-dir", session.dir,
      "--timeline-out", session.timelinePath,
      "--mp3-out", session.mp3Path,
    ];
    if (seedParam && /^\d+$/.test(seedParam)) args.push("--seed", seedParam);

    const proc = spawn("node", args);
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("close", (code) => {
      if (code !== 0 || !fs.existsSync(session.timelinePath) || !fs.existsSync(session.mp3Path)) {
        fs.rmSync(session.dir, { recursive: true, force: true });
        res.statusCode = 500;
        res.end(stderr || "Spot difference generation failed");
        return;
      }
      store.register(session);
      const timeline = JSON.parse(fs.readFileSync(session.timelinePath, "utf8"));
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(
        JSON.stringify({
          sessionId: session.sid,
          timeline,
          audioUrl: `/api/spot-audio?sid=${session.sid}&token=${session.token}`,
          frameAUrl: `/api/spot-frame?sid=${session.sid}&which=a`,
          frameBUrl: `/api/spot-frame?sid=${session.sid}&which=b`,
        })
      );
    });
  });
}

function countingGeneratorPlugin() {
  return {
    name: "counting-generator-api",
    configureServer(server) {
      attachStaticMp3DownloadGuard(server.middlewares);
      attachCountingMiddleware(server.middlewares);
      attachQuizMiddleware(server.middlewares);
      attachMathMiddleware(server.middlewares);
      attachWorldCountriesMiddleware(server.middlewares);
      attachSpotMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachStaticMp3DownloadGuard(server.middlewares);
      attachCountingMiddleware(server.middlewares);
      attachQuizMiddleware(server.middlewares);
      attachMathMiddleware(server.middlewares);
      attachWorldCountriesMiddleware(server.middlewares);
      attachSpotMiddleware(server.middlewares);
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

const EXTRA_ALLOWED_HOSTS = (process.env.VITE_ALLOWED_HOSTS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const ALLOWED_HOSTS = EXTRA_ALLOWED_HOSTS.includes("*")
  ? true
  : [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app", ".ngrok.io", ".trycloudflare.com", ...EXTRA_ALLOWED_HOSTS];

export default defineConfig({
  plugins: [countingGeneratorPlugin()],
  server: {
    host: true,
    allowedHosts: ALLOWED_HOSTS,
    watch: {
      ignored: ["**/out/**", "**/assets/**", "**/vois/**", "**/phrases/**", "**/voicebank/**"],
    },
  },
  preview: {
    host: true,
    allowedHosts: ALLOWED_HOSTS,
  },
  build: {
    rollupOptions: {
      input: getProjectInputs(),
    },
  },
});
