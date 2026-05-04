import { Router } from "express";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { generateVoice, ELEVEN_VOICES } from "../services/elevenlabs.js";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";

const router = Router();

const Body = z.object({
  text: z.string().min(1).max(8000),
  voice: z.string().optional()
});

const AUDIO_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || "./renders", "audio");

router.get("/voices", (_req, res) => {
  res.json({ voices: ELEVEN_VOICES });
});

router.post("/", asyncHandler(async (req, res) => {
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { text, voice } = parsed.data;

  const voiceId = ELEVEN_VOICES.find(v => v.id === voice || v.name.toLowerCase().startsWith((voice || "").toLowerCase()))?.id || voice;

  const buf = await generateVoice({ text, voiceId });

  await fs.mkdir(AUDIO_DIR, { recursive: true });
  const id = crypto.randomBytes(6).toString("hex");
  const file = path.join(AUDIO_DIR, `${id}.mp3`);
  await fs.writeFile(file, buf);

  res.json({
    id,
    fileUrl: `/static/renders/audio/${id}.mp3`,
    mp3Base64: buf.toString("base64"),
    mimeType: "audio/mpeg"
  });
}));

export default router;
