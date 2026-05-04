const RAW = (import.meta.env.VITE_API_BASE_URL || "").trim();
export const API_BASE = RAW.replace(/\/+$/, "");

async function request(path, { method = "POST", body, headers, signal } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(headers || {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal,
    credentials: "omit"
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!res.ok) {
    const err = new Error(data?.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  generateScript: (payload) => request("/api/script", { body: payload }),
  improvePrompt: (prompt) => request("/api/script/improve", { body: { prompt } }),
  fetchIdeas: () => request("/api/script/ideas", { body: {} }),
  generateImages: (prompts) => request("/api/images", { body: { prompts } }),
  regenerateImage: (prompt) => request("/api/images/regenerate", { body: { prompt } }),
  generateAudio: (text, voice) => request("/api/audio", { body: { text, voice } }),
  renderVideo: (payload) => request("/api/render", { body: payload }),
  uploadYouTube: async ({ accessToken, title, description, videoUrl, file }) => {
    const fd = new FormData();
    fd.append("title", title);
    if (description) fd.append("description", description);
    if (videoUrl) fd.append("videoUrl", videoUrl);
    if (file) fd.append("video", file);
    const res = await fetch(`${API_BASE}/api/upload-youtube`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: fd
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }
};

export function buildVideoSrc(urlOrPath) {
  if (!urlOrPath) return "";
  if (/^https?:\/\//.test(urlOrPath)) return urlOrPath;
  return `${API_BASE}${urlOrPath}`;
}
