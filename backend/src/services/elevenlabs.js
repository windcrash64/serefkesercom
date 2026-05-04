import { HttpError } from "../middleware/errorHandler.js";

const BASE = "https://api.elevenlabs.io/v1";

function requireKey() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new HttpError(500, "ELEVENLABS_API_KEY not configured", false);
  return key;
}

export const ELEVEN_VOICES = [
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah (Soft)" },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte (Warm)" },
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam (Deep)" },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George (British)" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie (Casual)" },
  { id: "TxGEqnHWrfWFTfGW9XjX", name: "Josh (Young)" },
  { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel (News)" },
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica (Friendly)" }
];

export async function generateVoice({ text, voiceId, modelId } = {}) {
  const key = requireKey();
  const v = voiceId || process.env.ELEVENLABS_VOICE_ID || ELEVEN_VOICES[0].id;
  const m = modelId || process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";

  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(`${BASE}/text-to-speech/${v}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text,
          model_id: m,
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.0, use_speaker_boost: true }
        })
      });

      if (!res.ok) {
        const body = await res.text();
        let msg;
        try { msg = JSON.parse(body)?.detail?.message || JSON.parse(body)?.detail || body; }
        catch { msg = body; }
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          throw new HttpError(res.status, `ElevenLabs: ${msg}`);
        }
        lastErr = new Error(`ElevenLabs HTTP ${res.status}: ${msg}`);
        continue;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new HttpError(502, "Empty audio from ElevenLabs");
      return buf;
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
    }
    if (i < 1) await new Promise(r => setTimeout(r, 1500));
  }
  throw new HttpError(502, lastErr?.message || "ElevenLabs failure");
}
