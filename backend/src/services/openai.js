import { HttpError } from "../middleware/errorHandler.js";

const CHAT_URL = "https://api.openai.com/v1/chat/completions";

function requireKey() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new HttpError(500, "OPENAI_API_KEY not configured", false);
  return key;
}

async function fetchWithRetry(url, options, retries = 2) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return await res.json();
      const body = await res.text();
      let parsed;
      try { parsed = JSON.parse(body); } catch { parsed = { error: { message: body } }; }
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        throw new HttpError(res.status, parsed.error?.message || "OpenAI error");
      }
      lastErr = new Error(parsed.error?.message || `HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
    }
    if (i < retries) await new Promise(r => setTimeout(r, 2 ** i * 1000));
  }
  throw new HttpError(502, lastErr?.message || "OpenAI failure");
}

export function safeParseJson(text, fallback = null) {
  if (!text || typeof text !== "string") return fallback;
  let cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const objStart = cleaned.indexOf("{");
  const objEnd = cleaned.lastIndexOf("}");
  const arrStart = cleaned.indexOf("[");
  const arrEnd = cleaned.lastIndexOf("]");
  try {
    if (objStart !== -1 && objEnd !== -1 && (arrStart === -1 || objStart < arrStart)) {
      return JSON.parse(cleaned.substring(objStart, objEnd + 1));
    }
    if (arrStart !== -1 && arrEnd !== -1) {
      return JSON.parse(cleaned.substring(arrStart, arrEnd + 1));
    }
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

export async function chatComplete({ system, prompt, jsonMode = false, model } = {}) {
  const key = requireKey();
  const m = model || process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini";
  const messages = [];
  if (system) messages.push({ role: "system", content: system });
  messages.push({ role: "user", content: prompt });

  const body = {
    model: m,
    messages,
    temperature: 0.8,
    ...(jsonMode ? { response_format: { type: "json_object" } } : {})
  };

  const data = await fetchWithRetry(CHAT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new HttpError(502, "Empty response from OpenAI");
  return text;
}
