import { Router } from "express";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import pLimit from "p-limit";
import { generateImage } from "../services/stability.js";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";

const router = Router();

const Body = z.object({
  prompts: z.array(z.string().min(2).max(1000)).min(1).max(10),
  style: z.string().default("cinematic")
});

const RegenBody = z.object({
  prompt: z.string().min(2).max(1000),
  style: z.string().default("cinematic")
});

const IMG_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || "./renders", "images");

async function saveImage(b64) {
  await fs.mkdir(IMG_DIR, { recursive: true });
  const id = crypto.randomBytes(6).toString("hex");
  const file = path.join(IMG_DIR, `${id}.png`);
  await fs.writeFile(file, Buffer.from(b64, "base64"));
  return { id, file, url: `/static/renders/images/${id}.png` };
}

router.post("/", asyncHandler(async (req, res) => {
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { prompts, style } = parsed.data;

  const limit = pLimit(3);
  const results = await Promise.allSettled(
    prompts.map(p => limit(async () => {
      const b64 = await generateImage({ prompt: p, aspectRatio: "9:16", stylePreset: style });
      const { url } = await saveImage(b64);
      return { dataUrl: `data:image/png;base64,${b64}`, url };
    }))
  );

  const images = results.map((r, i) => ({
    index: i,
    ok: r.status === "fulfilled",
    image: r.status === "fulfilled" ? r.value.dataUrl : null,
    fileUrl: r.status === "fulfilled" ? r.value.url : null,
    error: r.status === "rejected" ? (r.reason?.message || "failed") : null
  }));

  res.json({ images });
}));

router.post("/regenerate", asyncHandler(async (req, res) => {
  const parsed = RegenBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const b64 = await generateImage({
    prompt: parsed.data.prompt,
    aspectRatio: "9:16",
    stylePreset: parsed.data.style
  });
  const { url } = await saveImage(b64);
  res.json({ image: `data:image/png;base64,${b64}`, fileUrl: url });
}));

export default router;
