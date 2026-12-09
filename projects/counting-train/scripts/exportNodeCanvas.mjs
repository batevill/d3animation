import { createCanvas } from "@napi-rs/canvas";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { spawnVideoEncoder, writeToPipe } from "../../../shared/exportVideo.mjs";
import { renderCountingFrame } from "../src/drawWorld.js";

if (!isMainThread) {
  const { width, height, fps, timeline, sab, frameBytes } = workerData;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const shared = Buffer.from(sab);

  parentPort.on("message", ({ frameIdx, slotIdx }) => {
    try {
      renderCountingFrame(ctx, frameIdx / fps, timeline);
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

async function renderSequential(ctx, canvas, ffmpeg, totalFrames, fps, timeline) {
  for (let f = 0; f < totalFrames; f++) {
    renderCountingFrame(ctx, f / fps, timeline);
    await writeToPipe(ffmpeg.stdin, canvas.data());

    if ((f + 1) % 150 === 0 || f === totalFrames - 1) {
      console.log(`  Rendered ${f + 1}/${totalFrames} frames`);
    }
  }
}

async function renderParallel(ffmpeg, totalFrames, fps, width, height, timeline, workerCount) {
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
      workerData: { width, height, fps, timeline, sab, frameBytes },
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
 * Headless Chrome-free counting-train video exporter using @napi-rs/canvas (Node Skia)
 * and direct raw RGBA piping into FFmpeg.
 */
export async function exportNodeCanvasVideo({
  timelinePath,
  outVideoPath,
  outAudioPath,
  fps = 30,
  width = 1080,
  height = 1920,
  preset = "veryfast",
  crf = 18,
}) {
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
      await renderParallel(ffmpeg, totalFrames, fps, width, height, timeline, workerCount);
    } else {
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      await renderSequential(ctx, canvas, ffmpeg, totalFrames, fps, timeline);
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
