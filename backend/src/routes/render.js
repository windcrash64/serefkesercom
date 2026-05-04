import { Router } from "express";
import { z } from "zod";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { renderVideo } from "../services/ffmpeg.js";
import { transcribeWithWords } from "../services/whisper.js";
import { buildAssFromWords } from "../services/ass.js";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";

const router = Router();

const Body = z.object({
  images: z.array(z.string().min(20)).min(1).max(20),
  audioMp3Base64: z.string().min(20).optional(),
  audioFileUrl: z.string().optional(),
  minDuration: z.number().int().min(5).max(300).default(30),
  subtitles: z.boolean().default(true),
  language: z.string().optional()
}).refine(d => d.audioMp3Base64 || d.audioFileUrl, {
  message: "audioMp3Base64 or audioFileUrl required"
});

const TMP = path.resolve(process.env.RENDER_TMP_DIR || "./tmp");

router.post("/", asyncHandler(async (req, res) => {
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { images, audioMp3Base64, audioFileUrl, minDuration, subtitles, language } = parsed.data;

  let audioFilePath;
  let cleanupAudio;

  if (audioFileUrl) {
    const renderDir = path.resolve(process.env.RENDER_OUTPUT_DIR || "./renders");
    const rel = audioFileUrl.replace(/^\/static\/renders\//, "");
    audioFilePath = path.join(renderDir, rel);
  } else {
    await fs.mkdir(TMP, { recursive: true });
    const tempId = crypto.randomBytes(6).toString("hex");
    audioFilePath = path.join(TMP, `audio_${tempId}.mp3`);
    await fs.writeFile(audioFilePath, Buffer.from(audioMp3Base64, "base64"));
    cleanupAudio = audioFilePath;
  }

  let assContent = null;
  if (subtitles) {
    try {
      const { words } = await transcribeWithWords({ filePath: audioFilePath, language });
      assContent = buildAssFromWords({ words });
    } catch (e) {
      console.warn("[render] whisper failed, continuing without subtitles:", e.message);
    }
  }

  try {
    const out = await renderVideo({
      images,
      audioFilePath,
      minDurationSec: minDuration,
      assContent
    });
    res.json({ id: out.id, url: out.url, durationSec: out.durationSec, hasSubtitles: !!assContent });
  } catch (err) {
    throw new HttpError(500, `Render failed: ${err.message}`, false);
  } finally {
    if (cleanupAudio) fs.unlink(cleanupAudio).catch(() => {});
  }
}));

export default router;
