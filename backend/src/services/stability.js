import { HttpError } from "../middleware/errorHandler.js";

const ENDPOINT = "https://api.stability.ai/v2beta/stable-image/generate/core";

function requireKey() {
  const key = process.env.STABILITY_API_KEY;
  if (!key) throw new HttpError(500, "STABILITY_API_KEY not configured", false);
  return key;
}

export async function generateImage({ prompt, aspectRatio = "9:16", stylePreset = "cinematic" } = {}) {
  const key = requireKey();

  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const fd = new FormData();
      fd.append("prompt", prompt);
      fd.append("aspect_ratio", aspectRatio);
      fd.append("output_format", "png");
      if (stylePreset) fd.append("style_preset", stylePreset);

      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, Accept: "image/*" },
        body: fd
      });

      if (!res.ok) {
        const body = await res.text();
        let msg;
        try { msg = JSON.parse(body)?.errors?.join(", ") || JSON.parse(body)?.message || body; }
        catch { msg = body; }
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          throw new HttpError(res.status, `Stability: ${msg}`);
        }
        lastErr = new Error(`Stability HTTP ${res.status}: ${msg}`);
        continue;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new HttpError(502, "Empty image from Stability");
      return buf.toString("base64");
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
    }
    if (i < 1) await new Promise(r => setTimeout(r, 1500));
  }
  throw new HttpError(502, lastErr?.message || "Stability failure");
}
