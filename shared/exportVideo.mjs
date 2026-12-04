import { build } from "vite";
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function startStaticServer(rootDir, port) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || "/").split("?")[0];
      const relPath = cleanPath === "/" ? "index.html" : cleanPath.replace(/^\/+/, "");
      const filePath = path.join(rootDir, relPath);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/**
 * Shared deterministic 1080x1920 Shorts video exporter (Playwright + FFmpeg).
 */
export async function exportShortsVideo({
  entryUrlPath,
  outVideoPath,
  outAudioPath,
  fps = 30,
  width = 1080,
  height = 1920,
  port = 5180,
  webgl = false,
}) {
  const distDir = path.resolve("dist");
  fs.mkdirSync(path.dirname(outVideoPath), { recursive: true });

  if (!fs.existsSync(outAudioPath)) {
    throw new Error(`Missing audio track: ${outAudioPath}`);
  }

  console.log("1/3 Building production bundle & starting static server...");
  await build({ logLevel: "silent" });
  const server = await startStaticServer(distDir, port);

  const launchArgs = ["--no-sandbox", "--disable-dev-shm-usage"];
  if (webgl) {
    launchArgs.push("--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist");
  }

  let browser;
  try {
    console.log(`2/3 Launching headless Chrome (${width}x${height})...`);
    browser = await chromium.launch({
      executablePath: "/usr/bin/google-chrome",
      headless: true,
      args: launchArgs,
    });

    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });

    page.on("pageerror", (err) => console.error("[pageerror]", err));

    const targetUrl = `http://127.0.0.1:${port}/${entryUrlPath.replace(/^\/+/, "")}?export=1`;
    await page.goto(targetUrl, { waitUntil: "load" });
    await page.waitForFunction(() => window.__READY === true);

    const duration = await page.evaluate(() => window.__DURATION);
    const totalFrames = Math.ceil(duration * fps);
    console.log(`Rendering ${totalFrames} frames at ${fps} fps (${duration}s)...`);

    const ffmpeg = spawn("ffmpeg", [
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "-r",
      String(fps),
      "-i",
      "pipe:0",
      "-i",
      outAudioPath,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-shortest",
      "-movflags",
      "+faststart",
      outVideoPath,
    ]);

    let ffmpegErr = "";
    ffmpeg.stderr.on("data", (d) => {
      ffmpegErr += d.toString();
    });

    const ffmpegDone = new Promise((resolve, reject) => {
      ffmpeg.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg failed (${code}):\n${ffmpegErr}`));
      });
    });

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      await page.evaluate((timeSec) => {
        window.__renderAt(timeSec);
      }, t);

      const pngBuffer = await page.screenshot({ type: "png" });
      if (!ffmpeg.stdin.write(pngBuffer)) {
        await new Promise((r) => ffmpeg.stdin.once("drain", r));
      }

      if ((f + 1) % 150 === 0 || f === totalFrames - 1) {
        console.log(`  Captured ${f + 1}/${totalFrames} frames`);
      }
    }

    ffmpeg.stdin.end();
    await ffmpegDone;
    console.log(`3/3 Exported successfully: ${outVideoPath}`);
  } finally {
    if (browser) await browser.close();
    await new Promise((r) => server.close(r));
  }
}

