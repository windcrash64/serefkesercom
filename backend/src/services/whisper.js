import fs from "node:fs";
import { HttpError } from "../middleware/errorHandler.js";

const ENDPOINT = "https://api.openai.com/v1/audio/transcriptions";

function requireKey() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new HttpError(500, "OPENAI_API_KEY not configured", false);
  return key;
}

export async function transcribeWithWords({ filePath, language } = {}) {
  const key = requireKey();
  if (!fs.existsSync(filePath)) throw new HttpError(400, "audio file not found");

  const fd = new FormData();
  fd.append("file", new Blob([fs.readFileSync(filePath)], { type: "audio/mpeg" }), "audio.mp3");
  fd.append("model", "whisper-1");
  fd.append("response_format", "verbose_json");
  fd.append("timestamp_granularities[]", "word");
  if (language) fd.append("language", language);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: fd
  });

  if (!res.ok) {
    const body = await res.text();
    let msg;
    try { msg = JSON.parse(body)?.error?.message || body; } catch { msg = body; }
    throw new HttpError(res.status, `Whisper: ${msg}`);
  }

  const data = await res.json();
  const words = (data.words || []).map(w => ({
    word: w.word,
    start: w.start,
    end: w.end
  }));
  return { words, duration: data.duration, language: data.language };
}
