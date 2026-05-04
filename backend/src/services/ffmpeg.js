import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import ffprobeInstaller from "@ffprobe-installer/ffprobe";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

if (ffmpegPath) ffmpeg.setFfmpegPath(ffmpegPath);
if (ffprobeInstaller?.path) ffmpeg.setFfprobePath(ffprobeInstaller.path);

const TMP = path.resolve(process.env.RENDER_TMP_DIR || "./tmp");
const OUT = path.resolve(process.env.RENDER_OUTPUT_DIR || "./renders");

const W = 720;
const H = 1280;
const FPS = 30;
const XFADE = 0.5;

function probeDurationSec(file) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(file, (err, data) => {
      if (err) return reject(err);
      const d = data?.format?.duration;
      if (!d || d <= 0) return reject(new Error("Could not probe audio duration"));
      resolve(Number(d));
    });
  });
}

async function writeImageInputs(images, dir) {
  const paths = [];
  for (let i = 0; i < images.length; i++) {
    const m = /^data:image\/\w+;base64,(.+)$/.exec(images[i]);
    const b64 = m ? m[1] : images[i];
    const p = path.join(dir, `frame_${String(i).padStart(4, "0")}.png`);
    await fs.writeFile(p, Buffer.from(b64, "base64"));
    paths.push(p);
  }
  return paths;
}

async function writeAudio({ audioMp3Base64, audioFilePath }, dir) {
  if (audioFilePath) {
    const dest = path.join(dir, "audio.mp3");
    await fs.copyFile(audioFilePath, dest);
    return dest;
  }
  if (audioMp3Base64) {
    const dest = path.join(dir, "audio.mp3");
    await fs.writeFile(dest, Buffer.from(audioMp3Base64, "base64"));
    return dest;
  }
  throw new Error("audio input required");
}

function buildFilterGraph({ imageCount, perImageDuration, lastImageExtraDuration, finalDuration, fadeOutDuration }) {
  const lines = [];

  for (let i = 0; i < imageCount; i++) {
    const isLast = i === imageCount - 1;
    const dur = isLast ? perImageDuration + lastImageExtraDuration : perImageDuration;
    const zoomDir = i % 2 === 0;

    const zExpr = zoomDir
      ? `if(eq(on,0),1.0,min(1.25,zoom+0.0006))`
      : `if(eq(on,0),1.25,max(1.0,zoom-0.0006))`;

    lines.push(
      `[${i}:v]loop=loop=-1:size=1:start=0,fps=${FPS},` +
      `scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},` +
      `zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS},` +
      `setsar=1,trim=duration=${dur.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`
    );
  }

  if (imageCount === 1) {
    lines.push(`[v0]format=yuv420p[vout]`);
  } else {
    let prev = "v0";
    let cumulative = perImageDuration;
    for (let i = 1; i < imageCount; i++) {
      const isLastChain = i === imageCount - 1;
      const out = isLastChain ? "vmix" : `vx${i}`;
      const offset = cumulative - XFADE;
      lines.push(`[${prev}][v${i}]xfade=transition=fade:duration=${XFADE}:offset=${offset.toFixed(3)}[${out}]`);
      prev = out;
      const thisDur = (i === imageCount - 1) ? perImageDuration + lastImageExtraDuration : perImageDuration;
      cumulative += thisDur - XFADE;
    }
    lines.push(`[vmix]format=yuv420p,trim=duration=${finalDuration.toFixed(3)},setpts=PTS-STARTPTS[vout]`);
  }

  const fadeStart = Math.max(0, finalDuration - fadeOutDuration);
  lines.push(
    `[${imageCount}:a]apad=whole_dur=${finalDuration.toFixed(3)},` +
    `afade=t=out:st=${fadeStart.toFixed(3)}:d=${fadeOutDuration.toFixed(3)},` +
    `atrim=duration=${finalDuration.toFixed(3)},asetpts=PTS-STARTPTS[aout]`
  );

  return lines.join(";");
}

async function renderMaster({ imagePaths, audioPath, perImageDuration, lastImageExtraDuration, finalDuration, outFile }) {
  const filterGraph = buildFilterGraph({
    imageCount: imagePaths.length,
    perImageDuration,
    lastImageExtraDuration,
    finalDuration,
    fadeOutDuration: Math.min(1.5, finalDuration * 0.15)
  });

  return new Promise((resolve, reject) => {
    const cmd = ffmpeg();
    imagePaths.forEach(p => cmd.input(p).inputOptions(["-loop 1", `-t ${(perImageDuration + lastImageExtraDuration).toFixed(3)}`]));
    cmd.input(audioPath);

    cmd
      .complexFilter(filterGraph)
      .outputOptions([
        "-map", "[vout]",
        "-map", "[aout]",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-t", finalDuration.toFixed(3),
        "-movflags", "+faststart"
      ])
      .on("start", cl => console.log("[ffmpeg master]", cl))
      .on("stderr", line => { if (line.includes("Error") || line.includes("error")) console.error("[ffmpeg stderr]", line); })
      .on("end", resolve)
      .on("error", (err) => reject(new Error(`master render: ${err.message}`)))
      .save(outFile);
  });
}

async function burnSubtitles({ inputFile, assFile, outFile }) {
  return new Promise((resolve, reject) => {
    const escaped = assFile.replace(/\\/g, "/").replace(/:/g, "\\:");

    ffmpeg(inputFile)
      .outputOptions([
        "-vf", `subtitles='${escaped}'`,
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-c:a", "copy",
        "-movflags", "+faststart",
        "-y"
      ])
      .on("start", cl => console.log("[ffmpeg subs]", cl))
      .on("stderr", line => { if (line.includes("Error") || line.includes("error")) console.error("[ffmpeg stderr]", line); })
      .on("end", resolve)
      .on("error", (err) => reject(new Error(`subtitle burn: ${err.message}`)))
      .save(outFile);
  });
}

export async function renderVideo({
  images,
  audioMp3Base64,
  audioFilePath,
  minDurationSec = 30,
  assContent = null
}) {
  if (!Array.isArray(images) || images.length === 0) throw new Error("images required");
  if (!audioMp3Base64 && !audioFilePath) throw new Error("audio required");

  const id = crypto.randomBytes(8).toString("hex");
  const workDir = path.join(TMP, id);
  await fs.mkdir(workDir, { recursive: true });
  await fs.mkdir(OUT, { recursive: true });

  try {
    const imagePaths = await writeImageInputs(images, workDir);
    const audioPath = await writeAudio({ audioMp3Base64, audioFilePath }, workDir);
    const audioDuration = await probeDurationSec(audioPath);

    const finalDuration = Math.max(audioDuration, minDurationSec);
    const baseImageDuration = 4.0;
    const baseTotalIfAllEqual = imagePaths.length * baseImageDuration - (imagePaths.length - 1) * XFADE;
    let perImageDuration = baseImageDuration;
    let lastImageExtraDuration = 0;

    if (baseTotalIfAllEqual >= finalDuration) {
      perImageDuration = (finalDuration + (imagePaths.length - 1) * XFADE) / imagePaths.length;
      lastImageExtraDuration = 0;
    } else {
      lastImageExtraDuration = finalDuration - baseTotalIfAllEqual;
    }

    const masterFile = path.join(workDir, "master.mp4");
    await renderMaster({
      imagePaths, audioPath, perImageDuration, lastImageExtraDuration, finalDuration,
      outFile: masterFile
    });

    let finalFile = path.join(OUT, `${id}.mp4`);

    if (assContent) {
      const assFile = path.join(workDir, "subs.ass");
      await fs.writeFile(assFile, assContent, "utf8");
      try {
        await burnSubtitles({ inputFile: masterFile, assFile, outFile: finalFile });
      } catch (e) {
        console.warn("[ffmpeg] subtitle burn failed, using master without subs:", e.message);
        await fs.copyFile(masterFile, finalFile);
      }
    } else {
      await fs.copyFile(masterFile, finalFile);
    }

    return { id, file: finalFile, url: `/static/renders/${id}.mp4`, durationSec: finalDuration };
  } finally {
    fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
