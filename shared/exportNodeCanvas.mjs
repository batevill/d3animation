import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { spawnVideoEncoder, writeToPipe } from "./exportVideo.mjs";

function resolveRendererUrl(rendererPath) {
  if (!rendererPath) {
    throw new Error("Missing rendererPath option for exportNodeCanvasVideo");
  }
  if (rendererPath.startsWith("file://")) return rendererPath;
  return pathToFileURL(path.resolve(rendererPath)).href;
}

if (!isMainThread) {
  const { width, height, fps, timeline, sab, frameBytes, rendererUrl, exportName } = workerData;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const shared = Buffer.from(sab);

  const renderFnPromise = import(rendererUrl).then((mod) => {
    const fn = mod[exportName];
    if (typeof fn !== "function") {
      throw new Error(`Export "${exportName}" is not a function in ${rendererUrl}`);
    }
    return fn;
  });

  parentPort.on("message", async ({ frameIdx, slotIdx }) => {
    try {
      const renderFn = await renderFnPromise;
      renderFn(ctx, frameIdx / fps, timeline);
      canvas.data().copy(shared, slotIdx * frameBytes);
      parentPort.postMessage({ frameIdx, slotIdx });
    } catch (err) {
      parentPort.postMessage({ error: err?.stack || err?.message || String(err) });
    }
  });
}

function writeSlotFlushed(stream, buf) {
  if (stream.destroyed || stream.writableEnded) {
    return Promise.reject(new Error("FFmpeg stdin pipe closed early"));
  }
  return new Promise((resolve, reject) => {
    stream.write(buf, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

async function renderSequential(ctx, canvas, ffmpeg, totalFrames, fps, timeline, renderFn) {
  for (let f = 0; f < totalFrames; f++) {
    renderFn(ctx, f / fps, timeline);
    await writeToPipe(ffmpeg.stdin, canvas.data());

    if ((f + 1) % 150 === 0 || f === totalFrames - 1) {
      console.log(`  Rendered ${f + 1}/${totalFrames} frames`);
    }
  }
}

async function renderParallel(ffmpeg, totalFrames, fps, width, height, timeline, workerCount, rendererUrl, exportName) {
  const frameBytes = width * height * 4;
  const slotCount = workerCount * 2;
  const sab = new SharedArrayBuffer(slotCount * frameBytes);
  const sharedBuf = Buffer.from(sab);
  const slotViews = Array.from({ length: slotCount }, (_, i) =>
    sharedBuf.subarray(i * frameBytes, (i + 1) * frameBytes)
  );

  const freeSlots = Array.from({ length: slotCount }, (_, i) => i);
  const idleWorkers = [];
  const ready = new Map();
  let nextDispatch = 0;
  let nextWrite = 0;
  let writing = false;

  const workers = Array.from({ length: workerCount }, () =>
    new Worker(new URL(import.meta.url), {
      workerData: { width, height, fps, timeline, sab, frameBytes, rendererUrl, exportName },
    })
  );

  try {
    await new Promise((resolve, reject) => {
      let settled = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      };

      const pumpDispatch = () => {
        while (!settled && nextDispatch < totalFrames && idleWorkers.length > 0 && freeSlots.length > 0) {
          const w = idleWorkers.pop();
          const slotIdx = freeSlots.pop();
          w.postMessage({ frameIdx: nextDispatch++, slotIdx });
        }
      };

      const pumpWrite = async () => {
        if (writing || settled) return;
        writing = true;
        try {
          while (!settled && ready.has(nextWrite)) {
            const slotIdx = ready.get(nextWrite);
            ready.delete(nextWrite);
            await writeSlotFlushed(ffmpeg.stdin, slotViews[slotIdx]);
            freeSlots.push(slotIdx);
            nextWrite++;
            if (nextWrite % 150 === 0 || nextWrite === totalFrames) {
              console.log(`  Rendered ${nextWrite}/${totalFrames} frames`);
            }
            pumpDispatch();
          }
          if (!settled && nextWrite >= totalFrames) {
            settled = true;
            resolve();
          }
        } catch (err) {
          fail(err);
        } finally {
          writing = false;
        }
      };

      for (const w of workers) {
        w.on("error", fail);
        w.on("exit", (code) => {
          if (!settled && code !== 0) {
            fail(new Error(`Node canvas worker exited with code ${code}`));
          }
        });
        w.on("message", (msg) => {
          if (msg.error) {
            fail(new Error(msg.error));
            return;
          }
          ready.set(msg.frameIdx, msg.slotIdx);
          idleWorkers.push(w);
          pumpWrite();
          pumpDispatch();
        });
        idleWorkers.push(w);
      }

      pumpDispatch();
    });
  } finally {
    await Promise.all(workers.map((w) => w.terminate().catch(() => {})));
  }
}

/**
 * Shared headless Chrome-free video exporter using @napi-rs/canvas (Node Skia)
 * and direct raw RGBA piping into FFmpeg.
 */
export async function exportNodeCanvasVideo({
  rendererPath,
  exportName = "renderFrame",
  timelinePath,
  outVideoPath,
  outAudioPath,
  fps = 30,
  width = 1080,
  height = 1920,
  preset = "veryfast",
  crf = 18,
}) {
  const rendererUrl = resolveRendererUrl(rendererPath);
  fs.mkdirSync(path.dirname(outVideoPath), { recursive: true });

  if (!fs.existsSync(timelinePath)) {
    throw new Error(`Missing timeline file: ${timelinePath}`);
  }
  if (!fs.existsSync(outAudioPath)) {
    throw new Error(`Missing audio track: ${outAudioPath}`);
  }

  const timeline = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const duration = timeline.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Invalid timeline duration: ${duration}`);
  }

  const totalFrames = Math.ceil(duration * fps);
  const workerCount = totalFrames >= 60 ? Math.min(8, Math.max(1, os.cpus().length - 2)) : 1;
  console.log(
    `1/2 Initializing Node Skia canvas (${width}x${height}, mode=node-skia-rgba, workers=${workerCount}, preset=${preset}, crf=${crf})...`
  );
  console.log(`Rendering ${totalFrames} frames at ${fps} fps (${duration}s)...`);

  const { ffmpeg, ffmpegDone } = spawnVideoEncoder({
    inputArgs: [
      "-f",
      "rawvideo",
      "-pixel_format",
      "rgba",
      "-video_size",
      `${width}x${height}`,
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",
    ],
    outAudioPath,
    outVideoPath,
    preset,
    crf,
  });

  try {
    if (workerCount > 1) {
      await renderParallel(ffmpeg, totalFrames, fps, width, height, timeline, workerCount, rendererUrl, exportName);
    } else {
      const mod = await import(rendererUrl);
      const renderFn = mod[exportName];
      if (typeof renderFn !== "function") {
        throw new Error(`Export "${exportName}" is not a function in ${rendererUrl}`);
      }
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      await renderSequential(ctx, canvas, ffmpeg, totalFrames, fps, timeline, renderFn);
    }
    ffmpeg.stdin.end();
    await ffmpegDone;
    console.log(`2/2 Exported successfully: ${outVideoPath}`);
  } catch (err) {
    if (!ffmpeg.stdin.destroyed && !ffmpeg.stdin.writableEnded) {
      ffmpeg.stdin.destroy();
    }
    ffmpeg.kill("SIGKILL");
    await ffmpegDone.catch(() => {});
    throw err;
  }
}
