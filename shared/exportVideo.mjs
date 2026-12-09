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

function startStaticServer(rootDir, port, { maxFrameBytes = 32 * 1024 * 1024, onFrame = null } = {}) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || "/").split("?")[0];
      if (req.method === "POST" && cleanPath === "/__frame") {
        if (!onFrame) {
          res.writeHead(404);
          res.end("Frame handler disabled");
          return;
        }
        const chunks = [];
        let received = 0;
        req.on("data", (chunk) => {
          received += chunk.length;
          if (received <= maxFrameBytes) {
            chunks.push(chunk);
          }
        });
        req.on("end", async () => {
          if (received === 0 || received > maxFrameBytes) {
            res.writeHead(400);
            res.end(`Invalid frame size: ${received}`);
            return;
          }
          try {
            await onFrame(Buffer.concat(chunks, received));
            res.writeHead(200);
            res.end("ok");
          } catch (err) {
            res.writeHead(500);
            res.end(err.message);
          }
        });
        return;
      }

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

export async function writeToPipe(stream, buf) {
  if (stream.destroyed || stream.writableEnded) {
    throw new Error("FFmpeg stdin pipe closed early");
  }
  if (!stream.write(buf)) {
    await new Promise((resolve, reject) => {
      const onDrain = () => {
        cleanup();
        resolve();
      };
      const onError = (err) => {
        cleanup();
        reject(err);
      };
      const cleanup = () => {
        stream.off("drain", onDrain);
        stream.off("error", onError);
      };
      stream.once("drain", onDrain);
      stream.once("error", onError);
    });
  }
}

/**
 * Spawns FFmpeg H.264/AAC MP4 encoder reading video frames from stdin and muxing outAudioPath.
 */
export function spawnVideoEncoder({ inputArgs, outAudioPath, outVideoPath, preset, crf = 18 }) {
  const ffmpeg = spawn("ffmpeg", [
    "-y",
    ...inputArgs,
    "-i",
    outAudioPath,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    preset,
    "-crf",
    String(crf),
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    "-movflags",
    "+faststart",
    outVideoPath,
  ]);
  ffmpeg.stdin.on("error", () => {});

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

  return { ffmpeg, ffmpegDone };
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
  rawCanvas = false,
  rawCanvasSelector = "canvas",
  preset = rawCanvas ? "veryfast" : "medium",
}) {
  const distDir = path.resolve("dist");
  fs.mkdirSync(path.dirname(outVideoPath), { recursive: true });

  if (!fs.existsSync(outAudioPath)) {
    throw new Error(`Missing audio track: ${outAudioPath}`);
  }

  console.log("1/3 Building production bundle & starting static server...");
  await build({ logLevel: "silent" });

  let activeFfmpegStdin = null;
  const server = await startStaticServer(distDir, port, {
    onFrame: rawCanvas
      ? async (frameBuf) => {
          if (!activeFfmpegStdin) throw new Error("FFmpeg stdin is not ready");
          await writeToPipe(activeFfmpegStdin, frameBuf);
        }
      : null,
  });

  const launchArgs = ["--no-sandbox", "--disable-dev-shm-usage"];
  if (webgl) {
    launchArgs.push("--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist");
  }

  let browser;
  try {
    console.log(`2/3 Launching headless Chrome (${width}x${height}, mode=${rawCanvas ? "fast-canvas" : "png-screenshot"}, preset=${preset})...`);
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

    const { ffmpeg, ffmpegDone } = spawnVideoEncoder({
      inputArgs: ["-f", "image2pipe", "-vcodec", "png", "-r", String(fps), "-i", "pipe:0"],
      outAudioPath,
      outVideoPath,
      preset,
    });
    activeFfmpegStdin = ffmpeg.stdin;

    if (rawCanvas) {
      const batchSize = 30;
      for (let start = 0; start < totalFrames; start += batchSize) {
        const end = Math.min(totalFrames, start + batchSize);
        await page.evaluate(
          async ({ startFrame, endFrame, fpsVal, selector, expW, expH }) => {
            const canvasEl = document.querySelector(selector);
            if (!canvasEl) throw new Error(`Canvas not found: ${selector}`);
            if (canvasEl.width !== expW || canvasEl.height !== expH) {
              throw new Error(`Canvas size ${canvasEl.width}x${canvasEl.height} does not match ${expW}x${expH}`);
            }
            for (let f = startFrame; f < endFrame; f++) {
              window.__renderAt(f / fpsVal);
              const blob = await new Promise((resolve) => canvasEl.toBlob(resolve, "image/png"));
              if (!blob) throw new Error(`Canvas toBlob failed at frame ${f}`);
              const resp = await fetch("/__frame", { method: "POST", body: blob });
              if (!resp.ok) {
                throw new Error(`Frame upload failed (${resp.status}): ${await resp.text()}`);
              }
            }
          },
          { startFrame: start, endFrame: end, fpsVal: fps, selector: rawCanvasSelector, expW: width, expH: height }
        );
        if (end % 150 === 0 || end === totalFrames) {
          console.log(`  Captured ${end}/${totalFrames} frames`);
        }
      }
    } else {
      for (let f = 0; f < totalFrames; f++) {
        const t = f / fps;
        await page.evaluate((timeSec) => {
          window.__renderAt(timeSec);
        }, t);

        const pngBuffer = await page.screenshot({ type: "png" });
        await writeToPipe(ffmpeg.stdin, pngBuffer);

        if ((f + 1) % 150 === 0 || f === totalFrames - 1) {
          console.log(`  Captured ${f + 1}/${totalFrames} frames`);
        }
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

