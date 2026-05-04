import { Router } from "express";
import { z } from "zod";
import { chatComplete, safeParseJson } from "../services/openai.js";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";

const router = Router();

const ScriptBody = z.object({
  prompt: z.string().min(3).max(2000),
  platform: z.enum(["tiktok", "youtube", "instagram", "twitter"]).default("tiktok"),
  duration: z.number().int().min(15).max(120).default(30)
});

const ImproveBody = z.object({ prompt: z.string().min(3).max(2000) });

router.post("/", asyncHandler(async (req, res) => {
  const parsed = ScriptBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { prompt, platform, duration } = parsed.data;

  const text = await chatComplete({
    system: "Sen kisa-form sosyal medya videolari icin senaryolar yazan profesyonel bir icerik yazarisin. Cikti her zaman gecerli JSON formatindadir.",
    prompt: `Konu: ${prompt}\nPlatform: ${platform}\nSure: ${duration} saniye\n\nBu video icin 3 farkli sahne betimlemesi hazirla. Sahne betimlemeleri gorsel uretimi icin kullanilacak (Ingilizce, sinematik, detayli). Anlatim metnini Turkce yaz.\n\nSADECE su JSON formatinda don:\n{ "script": "Turkce anlatim metni (seslendirilecek)", "imagePrompts": ["scene 1 description in english", "scene 2 description in english", "scene 3 description in english"] }`,
    jsonMode: true
  });

  const data = safeParseJson(text);
  if (!data?.script || !Array.isArray(data?.imagePrompts) || data.imagePrompts.length === 0) {
    throw new HttpError(502, "Invalid script response from model");
  }
  res.json({ script: data.script, imagePrompts: data.imagePrompts });
}));

router.post("/improve", asyncHandler(async (req, res) => {
  const parsed = ImproveBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const text = await chatComplete({
    system: "Sen viral icerik uzmanisin. Verilen video fikirlerini daha cekici, akilda kalici ve viral olabilecek hale getirirsin.",
    prompt: `Asagidaki video fikrini viral olmasi icin gelistir ve daha etkileyici hale getir. SADECE gelistirilmis metni dondur, baska aciklama yapma:\n\n${parsed.data.prompt}`
  });
  res.json({ prompt: text.trim() });
}));

router.post("/ideas", asyncHandler(async (_req, res) => {
  const text = await chatComplete({
    system: "Sen sosyal medya trend uzmanisin. Cikti her zaman gecerli JSON formatindadir.",
    prompt: 'Turkce sosyal medya (TikTok, Instagram Reels, YouTube Shorts) icin 15 kisa ve viral video fikri uret. Fikirler guncel, cekici ve farkli kategorilerden olsun. SADECE su formatta JSON don:\n{ "ideas": ["fikir 1", "fikir 2", "fikir 3", ...] }',
    jsonMode: true
  });
  const obj = safeParseJson(text, {});
  const arr = Array.isArray(obj) ? obj : (Array.isArray(obj?.ideas) ? obj.ideas : null);
  if (!arr) throw new HttpError(502, "Invalid ideas response");
  res.json({ ideas: arr });
}));

export default router;
