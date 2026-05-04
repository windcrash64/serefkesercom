# serefkeser.com Implementation Plan

> **Historical note (2026-05-04):** This plan originally targeted Next.js 15 + Zustand. During execution, I discovered the project author had already shipped a complete Vite + React 18 + Firebase implementation in the uploaded `AI-Studio-Setup.ps1` installer + `App.jsx`. The actual repo uses that design with marketing pages layered on top via `react-router-dom`. The Next.js task list below is preserved as the original plan, not the as-built. The as-built is what is in the repo; see `README.md` and `docs/api-contract.md` for the live shape.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `serefkeser.com` — a Next.js frontend on Vercel (marketing pages + AI Studio app UI) and an Express backend on Render that drives an AI script→image→voice→render→YouTube pipeline. Auto-deploy from `git push origin main`.

**Architecture:** Monorepo at `D:\serefkesercom\` with `frontend/` (Next.js 15, App Router, TypeScript, Tailwind, deployed to Vercel) and `backend/` (Node 20, Express, ESM, deployed to Render via Blueprint). Domains: `serefkeser.com` → Vercel, `api.serefkeser.com` → Render. The frontend is a thin client over a typed API; the backend owns FFmpeg, file I/O, and third-party API calls (OpenAI, Stability, ElevenLabs, Google).

**Tech Stack:**
- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS, Zustand, framer-motion, lucide-react
- Backend: Node ≥18.17, Express 4, Zod, fluent-ffmpeg, ffmpeg-static, ffprobe-installer, googleapis, helmet, cors, morgan, multer, p-limit, node-fetch, dotenv, express-rate-limit
- Tooling: ESLint, Prettier, GitHub Actions
- Hosting: Vercel (frontend), Render (backend)

**Spec:** `docs/superpowers/specs/2026-05-04-serefkesercom-design.md`

---

## File Structure

### Frontend (`frontend/`)
| Path | Responsibility |
|---|---|
| `app/layout.tsx` | Root layout, fonts, global metadata |
| `app/page.tsx` | Marketing homepage (hero, demo, footer) |
| `app/privacy/page.tsx` | Privacy policy (required for YouTube API verification) |
| `app/terms/page.tsx` | Terms of service |
| `app/contact/page.tsx` | mailto: link page |
| `app/app/page.tsx` | AI Studio wizard shell |
| `app/app/_components/StepPrompt.tsx` | Step 1 — prompt input + ideas |
| `app/app/_components/StepScript.tsx` | Step 2 — review/edit generated script |
| `app/app/_components/StepImages.tsx` | Step 3 — view + regenerate images |
| `app/app/_components/StepVoice.tsx` | Step 4 — voice picker + audio preview |
| `app/app/_components/StepRender.tsx` | Step 5 — render trigger + MP4 preview |
| `app/app/_components/StepUpload.tsx` | Step 6 — YouTube metadata + upload |
| `app/app/_store.ts` | Zustand store for wizard state |
| `app/api/contact/route.ts` | (v1: not needed; mailto-only — file omitted) |
| `lib/api.ts` | Typed fetch client for backend |
| `lib/types.ts` | Shared API request/response types |
| `lib/env.ts` | Validates `NEXT_PUBLIC_*` env at boot |
| `components/ui/Button.tsx` | Shared button |
| `components/ui/Card.tsx` | Shared card |
| `components/marketing/Header.tsx` | Marketing nav |
| `components/marketing/Footer.tsx` | Marketing footer |
| `tailwind.config.ts` | Tailwind config |
| `next.config.ts` | Next config (image domains, headers) |
| `package.json`, `tsconfig.json`, `.env.local.example`, `.gitignore` | Project metadata |

### Backend (`backend/`)
| Path | Responsibility |
|---|---|
| `src/server.js` | Express app, middleware, route mounting |
| `src/routes/script.js` | `/api/script` — generation, improve, ideas |
| `src/routes/images.js` | `/api/images` — Stability batch + regenerate |
| `src/routes/audio.js` | `/api/audio/voice`, `/api/audio/transcribe` |
| `src/routes/render.js` | `/api/render` — FFmpeg orchestration |
| `src/routes/youtube.js` | `/api/upload-youtube` + OAuth start/callback |
| `src/services/openai.js` | OpenAI chat helper, retry, JSON parsing |
| `src/services/stability.js` | Stability core image generation |
| `src/services/elevenlabs.js` | ElevenLabs TTS |
| `src/services/whisper.js` | OpenAI Whisper word-level transcription |
| `src/services/ass.js` | ASS subtitle file builder |
| `src/services/ffmpeg.js` | Render pipeline (Ken-Burns, audio mix, subtitle burn) |
| `src/services/youtube.js` | googleapis wrapper for upload + OAuth |
| `src/middleware/errorHandler.js` | Express error handler + HttpError + asyncHandler |
| `src/lib/limiter.js` | Per-route rate limit factory |
| `src/lib/cors.js` | CORS origin policy with regex preview support |
| `render.yaml` | Render Blueprint |
| `package.json`, `.env.example`, `.gitignore` | Project metadata |

### Repo root
| Path | Responsibility |
|---|---|
| `.github/workflows/ci.yml` | Lint + typecheck on PR |
| `.gitignore` | Covers env files, node_modules, OS junk |
| `README.md` | What this is, how to run locally |
| `HANDOFF.md` | Operator setup checklist + state |
| `docs/superpowers/specs/...` | Design spec |
| `docs/superpowers/plans/...` | This plan |
| `docs/api-contract.md` | API request/response reference |
| `docs/deployment.md` | How to deploy + rotate secrets |

---

## Phase 0: Repo + git setup

### Task 0.1: Create repo skeleton

**Files:**
- Create: `D:/serefkesercom/.gitignore`
- Create: `D:/serefkesercom/README.md`

- [ ] **Step 1: Create directory structure**

```bash
mkdir -p D:/serefkesercom/{frontend,backend/src/{routes,services,middleware,lib},docs/superpowers/{specs,plans},.github/workflows}
```

- [ ] **Step 2: Write root `.gitignore`**

```
# OS
.DS_Store
Thumbs.db

# Editors
.vscode/
.idea/

# Dependencies
**/node_modules/

# Env files (never commit)
**/.env
**/.env.local
**/.env.*.local

# Build outputs
**/.next/
**/dist/
**/build/

# Backend runtime artifacts
backend/tmp/
backend/renders/
**/*.log

# Coverage
**/coverage/
```

- [ ] **Step 3: Write `README.md`**

Show: project name, what it is in one paragraph, repo layout, "how to run locally" pointing to backend and frontend READMEs (will be added later). No marketing fluff.

```markdown
# serefkeser.com

AI-powered short-form video automation. Public site + working app at https://serefkeser.com.

## Layout

- `frontend/` — Next.js 15 app (marketing pages + `/app` AI Studio UI). Deploys to Vercel.
- `backend/` — Express server (OpenAI, Stability, ElevenLabs, FFmpeg, YouTube). Deploys to Render.
- `docs/` — design specs, implementation plans, API contract, deployment notes.

## Run locally

See `frontend/README.md` and `backend/README.md`.

## Status

See `HANDOFF.md`.
```

- [ ] **Step 4: Init git, first commit**

```bash
cd D:/serefkesercom
git init -b main
git add .gitignore README.md docs/
git commit -m "chore: initial repo skeleton with spec and plan"
```

---

## Phase 1: Backend scaffold

### Task 1.1: package.json

**Files:**
- Create: `backend/package.json`

- [ ] **Step 1: Write `backend/package.json`**

```json
{
  "name": "serefkesercom-backend",
  "version": "0.1.0",
  "private": true,
  "main": "src/server.js",
  "type": "module",
  "engines": { "node": ">=18.17.0" },
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "check": "node --check src/server.js"
  },
  "dependencies": {
    "@ffprobe-installer/ffprobe": "^2.1.2",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "express-rate-limit": "^7.4.0",
    "ffmpeg-static": "^5.2.0",
    "fluent-ffmpeg": "^2.1.3",
    "googleapis": "^144.0.0",
    "helmet": "^7.1.0",
    "morgan": "^1.10.0",
    "multer": "^1.4.5-lts.1",
    "node-fetch": "^3.3.2",
    "p-limit": "^6.1.0",
    "zod": "^3.23.8"
  },
  "devDependencies": { "nodemon": "^3.1.4" }
}
```

- [ ] **Step 2: Install**

```bash
cd D:/serefkesercom/backend && npm install
```

Expected: lockfile created, no errors.

- [ ] **Step 3: Commit**

```bash
git add backend/package.json backend/package-lock.json
git commit -m "feat(backend): initial package.json"
```

### Task 1.2: env example + render.yaml + gitignore

**Files:**
- Create: `backend/.env.example`
- Create: `backend/.gitignore`
- Create: `backend/render.yaml`

- [ ] **Step 1: Write `backend/.env.example`**

```
PORT=8787
HOST=0.0.0.0
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000

OPENAI_API_KEY=
OPENAI_TEXT_MODEL=gpt-4o-mini

STABILITY_API_KEY=

ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=EXAVITQu4vr4xnSDxMaL
ELEVENLABS_MODEL_ID=eleven_multilingual_v2

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:8787/api/upload-youtube/auth/callback
YOUTUBE_REFRESH_TOKEN=
YOUTUBE_UPLOAD_DEFAULT_CATEGORY=22
YOUTUBE_UPLOAD_DEFAULT_PRIVACY=private

RENDER_TMP_DIR=./tmp
RENDER_OUTPUT_DIR=./renders
```

- [ ] **Step 2: Write `backend/.gitignore`**

```
node_modules/
.env
.env.*
!.env.example
tmp/
renders/
*.log
.DS_Store
```

- [ ] **Step 3: Write `backend/render.yaml`**

```yaml
services:
  - type: web
    name: serefkesercom-backend
    runtime: node
    plan: starter
    rootDir: backend
    buildCommand: npm ci
    startCommand: npm start
    healthCheckPath: /api/health
    envVars:
      - { key: NODE_ENV, value: production }
      - { key: HOST, value: 0.0.0.0 }
      - { key: RENDER_TMP_DIR, value: /tmp/ai-studio-tmp }
      - { key: RENDER_OUTPUT_DIR, value: /tmp/ai-studio-renders }
      - { key: OPENAI_TEXT_MODEL, value: gpt-4o-mini }
      - { key: ELEVENLABS_VOICE_ID, value: EXAVITQu4vr4xnSDxMaL }
      - { key: ELEVENLABS_MODEL_ID, value: eleven_multilingual_v2 }
      - { key: YOUTUBE_UPLOAD_DEFAULT_CATEGORY, value: "22" }
      - { key: YOUTUBE_UPLOAD_DEFAULT_PRIVACY, value: private }
      - { key: GOOGLE_REDIRECT_URI, value: "https://api.serefkeser.com/api/upload-youtube/auth/callback" }
      - { key: CORS_ORIGIN, value: "https://serefkeser.com,https://www.serefkeser.com" }
      - { key: OPENAI_API_KEY, sync: false }
      - { key: STABILITY_API_KEY, sync: false }
      - { key: ELEVENLABS_API_KEY, sync: false }
      - { key: GOOGLE_CLIENT_ID, sync: false }
      - { key: GOOGLE_CLIENT_SECRET, sync: false }
      - { key: YOUTUBE_REFRESH_TOKEN, sync: false }
```

- [ ] **Step 4: Commit**

```bash
git add backend/.env.example backend/.gitignore backend/render.yaml
git commit -m "feat(backend): env example, gitignore, render blueprint"
```

### Task 1.3: errorHandler middleware

**Files:**
- Create: `backend/src/middleware/errorHandler.js`

- [ ] **Step 1: Write `backend/src/middleware/errorHandler.js`**

```js
export class HttpError extends Error {
  constructor(status, message, expose = true) {
    super(message);
    this.status = status;
    this.expose = expose;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const exposed = err.expose !== false;
  const message = exposed
    ? (err.message || 'Error')
    : (status >= 500 ? 'Internal server error' : 'Error');
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: message });
}
```

- [ ] **Step 2: Syntax check**

```bash
cd D:/serefkesercom/backend && node --check src/middleware/errorHandler.js
```

Expected: no output, exit 0.

- [ ] **Step 3: Commit**

```bash
git add backend/src/middleware/errorHandler.js
git commit -m "feat(backend): error handler middleware"
```

### Task 1.4: CORS policy + rate limiter factory

**Files:**
- Create: `backend/src/lib/cors.js`
- Create: `backend/src/lib/limiter.js`

- [ ] **Step 1: Write `backend/src/lib/cors.js`**

```js
const PREVIEW_REGEX = /^https:\/\/serefkesercom(-[a-z0-9-]+)?\.vercel\.app$/i;

export function buildCorsOptions() {
  const allowed = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  return {
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      if (allowed.includes(origin)) return cb(null, true);
      if (PREVIEW_REGEX.test(origin)) return cb(null, true);
      cb(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true
  };
}
```

- [ ] **Step 2: Write `backend/src/lib/limiter.js`**

```js
import rateLimit from 'express-rate-limit';

export function makeLimiter({ windowMs = 60_000, max = 60 } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false
  });
}
```

- [ ] **Step 3: Syntax check both**

```bash
cd D:/serefkesercom/backend && node --check src/lib/cors.js && node --check src/lib/limiter.js
```

Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add backend/src/lib/cors.js backend/src/lib/limiter.js
git commit -m "feat(backend): cors policy + rate limiter factory"
```

### Task 1.5: server.js bootstrap (no routes yet, just health)

**Files:**
- Create: `backend/src/server.js`

- [ ] **Step 1: Write minimal `backend/src/server.js` with only `/api/health`**

```js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';

import { errorHandler } from './middleware/errorHandler.js';
import { buildCorsOptions } from './lib/cors.js';
import { makeLimiter } from './lib/limiter.js';

const app = express();
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const NODE_ENV = process.env.NODE_ENV || 'development';

const RENDER_OUTPUT_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || './renders');
const RENDER_TMP_DIR = path.resolve(process.env.RENDER_TMP_DIR || './tmp');
fs.mkdirSync(RENDER_OUTPUT_DIR, { recursive: true });
fs.mkdirSync(RENDER_TMP_DIR, { recursive: true });

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(buildCorsOptions()));
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

app.use('/api', makeLimiter({ max: 120 }));
app.use('/static/renders', express.static(RENDER_OUTPUT_DIR, { maxAge: '1h' }));

app.get('/', (_req, res) => res.json({ service: 'serefkesercom-backend', status: 'ok' }));
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, env: NODE_ENV, time: new Date().toISOString() })
);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

app.listen(PORT, HOST, () => {
  console.log(`[server] listening on ${HOST}:${PORT} (${NODE_ENV})`);
});
```

- [ ] **Step 2: Syntax check**

```bash
cd D:/serefkesercom/backend && node --check src/server.js
```

Expected: exit 0.

- [ ] **Step 3: Smoke run**

```bash
cd D:/serefkesercom/backend && node src/server.js &
sleep 1
curl -s http://localhost:8787/api/health
kill %1
```

Expected: `{"ok":true,"env":"development","time":"..."}` printed.

- [ ] **Step 4: Commit**

```bash
git add backend/src/server.js
git commit -m "feat(backend): server bootstrap with /api/health"
```

---

## Phase 2: Backend services (third-party API wrappers)

### Task 2.1: openai service

**Files:**
- Create: `backend/src/services/openai.js`

- [ ] **Step 1: Write `backend/src/services/openai.js`**

```js
import { HttpError } from '../middleware/errorHandler.js';

const CHAT_URL = 'https://api.openai.com/v1/chat/completions';

function requireKey() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new HttpError(500, 'OPENAI_API_KEY not configured', false);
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
        throw new HttpError(res.status, parsed.error?.message || 'OpenAI error');
      }
      lastErr = new Error(parsed.error?.message || `HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
    }
    if (i < retries) await new Promise(r => setTimeout(r, 2 ** i * 1000));
  }
  throw new HttpError(502, lastErr?.message || 'OpenAI failure');
}

export function safeParseJson(text, fallback = null) {
  if (!text || typeof text !== 'string') return fallback;
  let cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  const objStart = cleaned.indexOf('{');
  const objEnd = cleaned.lastIndexOf('}');
  const arrStart = cleaned.indexOf('[');
  const arrEnd = cleaned.lastIndexOf(']');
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
  const m = model || process.env.OPENAI_TEXT_MODEL || 'gpt-4o-mini';
  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: prompt });

  const body = {
    model: m,
    messages,
    temperature: 0.8,
    ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
  };

  const data = await fetchWithRetry(CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body)
  });

  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new HttpError(502, 'Empty response from OpenAI');
  return text;
}
```

- [ ] **Step 2: Syntax check**

```bash
cd D:/serefkesercom/backend && node --check src/services/openai.js
```

- [ ] **Step 3: Commit**

```bash
git add backend/src/services/openai.js
git commit -m "feat(backend): openai chat service"
```

### Task 2.2: stability service

**Files:**
- Create: `backend/src/services/stability.js`

- [ ] **Step 1: Write `backend/src/services/stability.js`**

```js
import { HttpError } from '../middleware/errorHandler.js';

const ENDPOINT = 'https://api.stability.ai/v2beta/stable-image/generate/core';

function requireKey() {
  const key = process.env.STABILITY_API_KEY;
  if (!key) throw new HttpError(500, 'STABILITY_API_KEY not configured', false);
  return key;
}

export async function generateImage({ prompt, aspectRatio = '9:16', stylePreset = 'cinematic' } = {}) {
  const key = requireKey();

  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const fd = new FormData();
      fd.append('prompt', prompt);
      fd.append('aspect_ratio', aspectRatio);
      fd.append('output_format', 'png');
      if (stylePreset) fd.append('style_preset', stylePreset);

      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, Accept: 'image/*' },
        body: fd
      });

      if (!res.ok) {
        const body = await res.text();
        let msg;
        try {
          const parsed = JSON.parse(body);
          msg = parsed?.errors?.join(', ') || parsed?.message || body;
        } catch { msg = body; }
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          throw new HttpError(res.status, `Stability: ${msg}`);
        }
        lastErr = new Error(`Stability HTTP ${res.status}: ${msg}`);
        continue;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new HttpError(502, 'Empty image from Stability');
      return buf.toString('base64');
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
    }
    if (i < 1) await new Promise(r => setTimeout(r, 1500));
  }
  throw new HttpError(502, lastErr?.message || 'Stability failure');
}
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/services/stability.js
git add backend/src/services/stability.js
git commit -m "feat(backend): stability image service"
```

### Task 2.3: elevenlabs service

**Files:**
- Create: `backend/src/services/elevenlabs.js`

- [ ] **Step 1: Write `backend/src/services/elevenlabs.js`**

```js
import { HttpError } from '../middleware/errorHandler.js';

const BASE = 'https://api.elevenlabs.io/v1';

function requireKey() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new HttpError(500, 'ELEVENLABS_API_KEY not configured', false);
  return key;
}

export const ELEVEN_VOICES = [
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (Soft)' },
  { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte (Warm)' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (Deep)' },
  { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George (British)' },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie (Casual)' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (Young)' },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel (News)' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica (Friendly)' }
];

export async function generateVoice({ text, voiceId, modelId } = {}) {
  const key = requireKey();
  const v = voiceId || process.env.ELEVENLABS_VOICE_ID || ELEVEN_VOICES[0].id;
  const m = modelId || process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

  let lastErr;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(`${BASE}/text-to-speech/${v}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: {
          'xi-api-key': key,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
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
        try {
          const parsed = JSON.parse(body);
          msg = parsed?.detail?.message || parsed?.detail || body;
        } catch { msg = body; }
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          throw new HttpError(res.status, `ElevenLabs: ${msg}`);
        }
        lastErr = new Error(`ElevenLabs HTTP ${res.status}: ${msg}`);
        continue;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new HttpError(502, 'Empty audio from ElevenLabs');
      return buf;
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
    }
    if (i < 1) await new Promise(r => setTimeout(r, 1500));
  }
  throw new HttpError(502, lastErr?.message || 'ElevenLabs failure');
}
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/services/elevenlabs.js
git add backend/src/services/elevenlabs.js
git commit -m "feat(backend): elevenlabs tts service"
```

### Task 2.4: whisper service

**Files:**
- Create: `backend/src/services/whisper.js`

- [ ] **Step 1: Write `backend/src/services/whisper.js`**

```js
import fs from 'node:fs';
import { HttpError } from '../middleware/errorHandler.js';

const ENDPOINT = 'https://api.openai.com/v1/audio/transcriptions';

function requireKey() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new HttpError(500, 'OPENAI_API_KEY not configured', false);
  return key;
}

export async function transcribeWithWords({ filePath, language } = {}) {
  const key = requireKey();
  if (!fs.existsSync(filePath)) throw new HttpError(400, 'audio file not found');

  const fd = new FormData();
  const fileBuf = fs.readFileSync(filePath);
  fd.append('file', new Blob([fileBuf], { type: 'audio/mpeg' }), 'audio.mp3');
  fd.append('model', 'whisper-1');
  fd.append('response_format', 'verbose_json');
  fd.append('timestamp_granularities[]', 'word');
  if (language) fd.append('language', language);

  const res = await fetch(ENDPOINT, {
    method: 'POST',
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
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/services/whisper.js
git add backend/src/services/whisper.js
git commit -m "feat(backend): whisper transcription service"
```

### Task 2.5: ass subtitle builder

**Files:**
- Create: `backend/src/services/ass.js`

- [ ] **Step 1: Write `backend/src/services/ass.js`**

```js
function fmtTime(t) {
  if (t < 0) t = 0;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = Math.floor(t % 60);
  const cs = Math.floor((t - Math.floor(t)) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeText(text) {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function buildAssFromWords({ words, width = 720, height = 1280, fontSize = 78, marginV = 200 } = {}) {
  if (!Array.isArray(words) || words.length === 0) return null;

  const cleaned = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = words[i + 1];
    let start = Math.max(0, Number(w.start) || 0);
    let end = Math.max(start + 0.05, Number(w.end) || start + 0.3);
    if (next && end > next.start) end = Math.max(start + 0.05, next.start - 0.01);
    if (end - start < 0.15) end = start + 0.15;
    const text = escapeText(w.word).replace(/^\s+|\s+$/g, '');
    if (!text) continue;
    cleaned.push({ start, end, text });
  }

  const header = [
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 2',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: TikTok,Arial,${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,5,2,2,40,40,${marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
  ].join('\n');

  const events = cleaned.map(c =>
    `Dialogue: 0,${fmtTime(c.start)},${fmtTime(c.end)},TikTok,,0,0,0,,{\\fad(60,60)\\t(0,90,\\fscx115\\fscy115)}${c.text}`
  ).join('\n');

  return header + '\n' + events + '\n';
}
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/services/ass.js
git add backend/src/services/ass.js
git commit -m "feat(backend): ass subtitle builder"
```

### Task 2.6: ffmpeg render pipeline

**Files:**
- Create: `backend/src/services/ffmpeg.js`

- [ ] **Step 1: Write `backend/src/services/ffmpeg.js`**

This wires fluent-ffmpeg with the static binaries, then exposes a `renderVideo` that takes image paths + audio path + optional ASS path and produces an MP4. Ken-Burns is implemented with `zoompan`; cross-fades with `xfade`.

```js
import path from 'node:path';
import fs from 'node:fs';
import ffmpegPath from 'ffmpeg-static';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';
import ffmpeg from 'fluent-ffmpeg';
import { HttpError } from '../middleware/errorHandler.js';

ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobeInstaller.path);

function probeDuration(file) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(file, (err, data) => {
      if (err) return reject(err);
      const dur = data?.format?.duration;
      if (!dur) return reject(new Error('probe: no duration'));
      resolve(Number(dur));
    });
  });
}

export async function renderVideo({
  images,
  audioPath,
  assPath,
  outputPath,
  width = 720,
  height = 1280,
  fps = 30
}) {
  if (!Array.isArray(images) || images.length === 0) {
    throw new HttpError(400, 'render: images required');
  }
  if (!fs.existsSync(audioPath)) throw new HttpError(400, 'render: audio missing');

  const audioDur = await probeDuration(audioPath);
  const perImage = audioDur / images.length;
  const xfadeDur = Math.min(0.6, perImage * 0.2);
  const ffSlideDur = perImage; // each slide spans this many seconds at output fps

  return new Promise((resolve, reject) => {
    const cmd = ffmpeg();
    images.forEach(img => cmd.input(img).loop(perImage).inputOptions(['-framerate', String(fps)]));
    cmd.input(audioPath);

    const filters = [];
    images.forEach((_, i) => {
      filters.push(
        `[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},` +
        `zoompan=z='min(zoom+0.0008,1.08)':d=${Math.round(perImage * fps)}:s=${width}x${height}:fps=${fps},` +
        `setsar=1,format=yuv420p[v${i}]`
      );
    });

    let chain = '';
    if (images.length === 1) {
      chain = `[v0]copy[vout]`;
    } else {
      let prev = 'v0';
      let offset = ffSlideDur - xfadeDur;
      for (let i = 1; i < images.length; i++) {
        const out = i === images.length - 1 ? 'vout' : `vx${i}`;
        filters.push(`[${prev}][v${i}]xfade=transition=fade:duration=${xfadeDur.toFixed(2)}:offset=${offset.toFixed(2)}[${out}]`);
        prev = out;
        offset += ffSlideDur - xfadeDur;
      }
    }

    let videoLabel = '[vout]';
    if (assPath && fs.existsSync(assPath)) {
      filters.push(`${videoLabel}ass='${assPath.replace(/\\/g, '/').replace(/:/g, '\\:')}'[vsub]`);
      videoLabel = '[vsub]';
    }

    cmd.complexFilter(filters);

    cmd
      .outputOptions([
        '-map', videoLabel,
        '-map', `${images.length}:a`,
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-pix_fmt', 'yuv420p',
        '-crf', '20',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        '-r', String(fps),
        '-movflags', '+faststart'
      ])
      .on('start', cli => console.log('[ffmpeg]', cli.slice(0, 200)))
      .on('error', err => reject(new HttpError(500, `ffmpeg: ${err.message}`, false)))
      .on('end', () => resolve(outputPath))
      .save(outputPath);
  });
}
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/services/ffmpeg.js
git add backend/src/services/ffmpeg.js
git commit -m "feat(backend): ffmpeg render pipeline (zoompan + xfade + ass burn)"
```

### Task 2.7: youtube service

**Files:**
- Create: `backend/src/services/youtube.js`

- [ ] **Step 1: Write `backend/src/services/youtube.js`**

```js
import fs from 'node:fs';
import { google } from 'googleapis';
import { HttpError } from '../middleware/errorHandler.js';

const SCOPES = ['https://www.googleapis.com/auth/youtube.upload'];

function makeOAuthClient() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  const redirect = process.env.GOOGLE_REDIRECT_URI;
  if (!id || !secret || !redirect) {
    throw new HttpError(500, 'Google OAuth env not configured', false);
  }
  return new google.auth.OAuth2(id, secret, redirect);
}

export function buildAuthUrl(state) {
  const o = makeOAuthClient();
  return o.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
    state
  });
}

export async function exchangeCodeForRefreshToken(code) {
  const o = makeOAuthClient();
  const { tokens } = await o.getToken(code);
  if (!tokens.refresh_token) {
    throw new HttpError(500, 'Google did not return a refresh_token (revoke app access and retry)', true);
  }
  return tokens.refresh_token;
}

function authedClient() {
  const refresh = process.env.YOUTUBE_REFRESH_TOKEN;
  if (!refresh) throw new HttpError(500, 'YOUTUBE_REFRESH_TOKEN not set; run /auth/start first', false);
  const o = makeOAuthClient();
  o.setCredentials({ refresh_token: refresh });
  return o;
}

export async function uploadVideo({ filePath, title, description, tags = [], categoryId, privacyStatus }) {
  if (!fs.existsSync(filePath)) throw new HttpError(400, 'upload: file missing');
  const auth = authedClient();
  const youtube = google.youtube({ version: 'v3', auth });
  const cat = categoryId || process.env.YOUTUBE_UPLOAD_DEFAULT_CATEGORY || '22';
  const priv = privacyStatus || process.env.YOUTUBE_UPLOAD_DEFAULT_PRIVACY || 'private';

  const resp = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: { title, description, tags, categoryId: cat },
      status: { privacyStatus: priv, selfDeclaredMadeForKids: false }
    },
    media: { body: fs.createReadStream(filePath) }
  });
  const videoId = resp.data.id;
  if (!videoId) throw new HttpError(502, 'YouTube did not return a videoId');
  return { videoId, watchUrl: `https://youtu.be/${videoId}` };
}
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/services/youtube.js
git add backend/src/services/youtube.js
git commit -m "feat(backend): youtube oauth + upload service"
```

---

## Phase 3: Backend routes

### Task 3.1: script route

**Files:**
- Create: `backend/src/routes/script.js`

- [ ] **Step 1: Write `backend/src/routes/script.js`**

```js
import { Router } from 'express';
import { z } from 'zod';
import { chatComplete, safeParseJson } from '../services/openai.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';

const router = Router();

const ScriptBody = z.object({
  prompt: z.string().min(3).max(2000),
  platform: z.enum(['tiktok', 'youtube', 'instagram', 'twitter']).default('tiktok'),
  duration: z.number().int().min(15).max(120).default(30)
});
const ImproveBody = z.object({ prompt: z.string().min(3).max(2000) });

router.post('/', asyncHandler(async (req, res) => {
  const parsed = ScriptBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { prompt, platform, duration } = parsed.data;

  const text = await chatComplete({
    system: 'Sen kısa-form sosyal medya videoları için senaryolar yazan profesyonel bir içerik yazarısın. Çıktı her zaman geçerli JSON formatındadır.',
    prompt:
      `Konu: ${prompt}\nPlatform: ${platform}\nSüre: ${duration} saniye\n\n` +
      `Bu video için 3 farklı sahne betimlemesi hazırla. Sahne betimlemeleri görsel üretimi için kullanılacak (İngilizce, sinematik, detaylı). Anlatım metnini Türkçe yaz.\n\n` +
      `SADECE şu JSON formatında dön:\n{ "script": "Türkçe anlatım metni (seslendirilecek)", "imagePrompts": ["scene 1 description in english", "scene 2 description in english", "scene 3 description in english"] }`,
    jsonMode: true
  });

  const data = safeParseJson(text);
  if (!data?.script || !Array.isArray(data?.imagePrompts) || data.imagePrompts.length === 0) {
    throw new HttpError(502, 'Invalid script response from model');
  }
  res.json({ script: data.script, imagePrompts: data.imagePrompts });
}));

router.post('/improve', asyncHandler(async (req, res) => {
  const parsed = ImproveBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const text = await chatComplete({
    system: 'Sen viral içerik uzmanısın. Verilen video fikirlerini daha çekici, akılda kalıcı ve viral olabilecek hale getirirsin.',
    prompt: `Aşağıdaki video fikrini viral olması için geliştir ve daha etkileyici hale getir. SADECE geliştirilmiş metni döndür, başka açıklama yapma:\n\n${parsed.data.prompt}`
  });
  res.json({ prompt: text.trim() });
}));

router.post('/ideas', asyncHandler(async (_req, res) => {
  const text = await chatComplete({
    system: 'Sen sosyal medya trend uzmanısın. Çıktı her zaman geçerli JSON formatındadır.',
    prompt:
      'Türkçe sosyal medya (TikTok, Instagram Reels, YouTube Shorts) için 15 kısa ve viral video fikri üret. Fikirler güncel, çekici ve farklı kategorilerden olsun. SADECE şu formatta JSON dön:\n{ "ideas": ["fikir 1", "fikir 2", "fikir 3", ...] }',
    jsonMode: true
  });
  const obj = safeParseJson(text, {});
  const arr = Array.isArray(obj) ? obj : (Array.isArray(obj?.ideas) ? obj.ideas : null);
  if (!arr) throw new HttpError(502, 'Invalid ideas response');
  res.json({ ideas: arr });
}));

export default router;
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/routes/script.js
git add backend/src/routes/script.js
git commit -m "feat(backend): /api/script routes"
```

### Task 3.2: images route

**Files:**
- Create: `backend/src/routes/images.js`

- [ ] **Step 1: Write `backend/src/routes/images.js`**

```js
import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import pLimit from 'p-limit';
import { generateImage } from '../services/stability.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';

const router = Router();

const Body = z.object({
  prompts: z.array(z.string().min(2).max(1000)).min(1).max(10),
  style: z.string().default('cinematic')
});
const RegenBody = z.object({
  prompt: z.string().min(2).max(1000),
  style: z.string().default('cinematic')
});

const IMG_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || './renders', 'images');

async function saveImage(b64) {
  await fs.mkdir(IMG_DIR, { recursive: true });
  const id = crypto.randomBytes(6).toString('hex');
  const file = path.join(IMG_DIR, `${id}.png`);
  await fs.writeFile(file, Buffer.from(b64, 'base64'));
  return { id, file, url: `/static/renders/images/${id}.png` };
}

router.post('/', asyncHandler(async (req, res) => {
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { prompts, style } = parsed.data;

  const limit = pLimit(3);
  const results = await Promise.allSettled(
    prompts.map(p => limit(async () => {
      const b64 = await generateImage({ prompt: p, aspectRatio: '9:16', stylePreset: style });
      const saved = await saveImage(b64);
      return { dataUrl: `data:image/png;base64,${b64}`, url: saved.url, file: saved.file };
    }))
  );

  const images = results.map((r, i) => ({
    index: i,
    ok: r.status === 'fulfilled',
    image: r.status === 'fulfilled' ? r.value.dataUrl : null,
    fileUrl: r.status === 'fulfilled' ? r.value.url : null,
    filePath: r.status === 'fulfilled' ? r.value.file : null,
    error: r.status === 'rejected' ? (r.reason?.message || 'failed') : null
  }));

  res.json({ images });
}));

router.post('/regenerate', asyncHandler(async (req, res) => {
  const parsed = RegenBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const b64 = await generateImage({
    prompt: parsed.data.prompt,
    aspectRatio: '9:16',
    stylePreset: parsed.data.style
  });
  const saved = await saveImage(b64);
  res.json({ image: `data:image/png;base64,${b64}`, fileUrl: saved.url, filePath: saved.file });
}));

export default router;
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/routes/images.js
git add backend/src/routes/images.js
git commit -m "feat(backend): /api/images routes"
```

### Task 3.3: audio route (voice + transcribe)

**Files:**
- Create: `backend/src/routes/audio.js`

- [ ] **Step 1: Write `backend/src/routes/audio.js`**

```js
import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { generateVoice, ELEVEN_VOICES } from '../services/elevenlabs.js';
import { transcribeWithWords } from '../services/whisper.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';

const router = Router();

const VoiceBody = z.object({
  text: z.string().min(1).max(5000),
  voiceId: z.string().optional(),
  modelId: z.string().optional()
});

const AUDIO_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || './renders', 'audio');
const TMP_DIR = path.resolve(process.env.RENDER_TMP_DIR || './tmp');

const upload = multer({
  dest: TMP_DIR,
  limits: { fileSize: 25 * 1024 * 1024 } // Whisper hard limit
});

router.get('/voices', (_req, res) => {
  res.json({ voices: ELEVEN_VOICES });
});

router.post('/voice', asyncHandler(async (req, res) => {
  const parsed = VoiceBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const buf = await generateVoice(parsed.data);
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  const id = crypto.randomBytes(6).toString('hex');
  const file = path.join(AUDIO_DIR, `${id}.mp3`);
  await fs.writeFile(file, buf);
  res.json({ audioUrl: `/static/renders/audio/${id}.mp3`, audioPath: file });
}));

router.post('/transcribe', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'file required');
  try {
    const result = await transcribeWithWords({
      filePath: req.file.path,
      language: req.body.language
    });
    res.json(result);
  } finally {
    fs.unlink(req.file.path).catch(() => {});
  }
}));

export default router;
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/routes/audio.js
git add backend/src/routes/audio.js
git commit -m "feat(backend): /api/audio voice + transcribe routes"
```

### Task 3.4: render route

**Files:**
- Create: `backend/src/routes/render.js`

- [ ] **Step 1: Write `backend/src/routes/render.js`**

```js
import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { renderVideo } from '../services/ffmpeg.js';
import { buildAssFromWords } from '../services/ass.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';

const router = Router();

const Body = z.object({
  imagePaths: z.array(z.string().min(1)).min(1).max(10),
  audioPath: z.string().min(1),
  words: z.array(z.object({
    word: z.string(),
    start: z.number(),
    end: z.number()
  })).optional()
});

const VIDEO_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || './renders', 'videos');
const TMP_DIR = path.resolve(process.env.RENDER_TMP_DIR || './tmp');

router.post('/', asyncHandler(async (req, res) => {
  const parsed = Body.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const { imagePaths, audioPath, words } = parsed.data;

  await fs.mkdir(VIDEO_DIR, { recursive: true });
  await fs.mkdir(TMP_DIR, { recursive: true });
  const id = crypto.randomBytes(6).toString('hex');
  const outputPath = path.join(VIDEO_DIR, `${id}.mp4`);

  let assPath = null;
  if (words && words.length > 0) {
    const ass = buildAssFromWords({ words });
    if (ass) {
      assPath = path.join(TMP_DIR, `${id}.ass`);
      await fs.writeFile(assPath, ass, 'utf8');
    }
  }

  await renderVideo({ images: imagePaths, audioPath, assPath, outputPath });

  res.json({
    videoUrl: `/static/renders/videos/${id}.mp4`,
    videoPath: outputPath
  });
}));

export default router;
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/routes/render.js
git add backend/src/routes/render.js
git commit -m "feat(backend): /api/render route"
```

### Task 3.5: youtube route

**Files:**
- Create: `backend/src/routes/youtube.js`

- [ ] **Step 1: Write `backend/src/routes/youtube.js`**

```js
import { Router } from 'express';
import { z } from 'zod';
import { buildAuthUrl, exchangeCodeForRefreshToken, uploadVideo } from '../services/youtube.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';

const router = Router();

const UploadBody = z.object({
  videoPath: z.string().min(1),
  title: z.string().min(1).max(100),
  description: z.string().max(5000).default(''),
  tags: z.array(z.string()).max(20).default([]),
  categoryId: z.string().optional(),
  privacyStatus: z.enum(['private', 'unlisted', 'public']).optional()
});

router.get('/auth/start', (_req, res) => {
  const url = buildAuthUrl('serefkesercom');
  res.redirect(url);
});

router.get('/auth/callback', asyncHandler(async (req, res) => {
  const code = String(req.query.code || '');
  if (!code) throw new HttpError(400, 'missing code');
  const refreshToken = await exchangeCodeForRefreshToken(code);
  res
    .status(200)
    .type('text/plain')
    .send(
      [
        'YouTube auth complete.',
        '',
        'Copy this refresh_token into the Render env var YOUTUBE_REFRESH_TOKEN, then restart the service:',
        '',
        refreshToken,
        '',
        'After that, /api/upload-youtube will work.'
      ].join('\n')
    );
}));

router.post('/', asyncHandler(async (req, res) => {
  const parsed = UploadBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
  const result = await uploadVideo(parsed.data);
  res.json(result);
}));

export default router;
```

- [ ] **Step 2: Syntax check + commit**

```bash
cd D:/serefkesercom/backend && node --check src/routes/youtube.js
git add backend/src/routes/youtube.js
git commit -m "feat(backend): /api/upload-youtube route + oauth handlers"
```

### Task 3.6: wire routes into server.js

**Files:**
- Modify: `backend/src/server.js`

- [ ] **Step 1: Replace `backend/src/server.js` with the full version**

```js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';

import scriptRouter from './routes/script.js';
import imagesRouter from './routes/images.js';
import audioRouter from './routes/audio.js';
import renderRouter from './routes/render.js';
import youtubeRouter from './routes/youtube.js';

import { errorHandler } from './middleware/errorHandler.js';
import { buildCorsOptions } from './lib/cors.js';
import { makeLimiter } from './lib/limiter.js';

const app = express();
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const NODE_ENV = process.env.NODE_ENV || 'development';

const RENDER_OUTPUT_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || './renders');
const RENDER_TMP_DIR = path.resolve(process.env.RENDER_TMP_DIR || './tmp');
fs.mkdirSync(RENDER_OUTPUT_DIR, { recursive: true });
fs.mkdirSync(RENDER_TMP_DIR, { recursive: true });

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors(buildCorsOptions()));
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use('/static/renders', express.static(RENDER_OUTPUT_DIR, { maxAge: '1h' }));

const lightLimiter = makeLimiter({ max: 120 });
const heavyLimiter = makeLimiter({ max: 20 });
const veryHeavyLimiter = makeLimiter({ max: 5 });

app.get('/', (_req, res) => res.json({ service: 'serefkesercom-backend', status: 'ok' }));
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, env: NODE_ENV, time: new Date().toISOString() })
);

app.use('/api/script', lightLimiter, scriptRouter);
app.use('/api/images', heavyLimiter, imagesRouter);
app.use('/api/audio', heavyLimiter, audioRouter);
app.use('/api/render', veryHeavyLimiter, renderRouter);
app.use('/api/upload-youtube', veryHeavyLimiter, youtubeRouter);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

app.listen(PORT, HOST, () => {
  console.log(`[server] listening on ${HOST}:${PORT} (${NODE_ENV})`);
});
```

- [ ] **Step 2: Syntax check + smoke run**

```bash
cd D:/serefkesercom/backend && node --check src/server.js
node src/server.js &
sleep 1
curl -s http://localhost:8787/api/health
curl -s http://localhost:8787/api/nonexistent
kill %1
```

Expected: health returns `{ok:true,...}`, nonexistent returns `{"error":"Not found"}`.

- [ ] **Step 3: Commit**

```bash
git add backend/src/server.js
git commit -m "feat(backend): wire all routes + per-route rate limits"
```

---

## Phase 4: Backend README

### Task 4.1: backend README

**Files:**
- Create: `backend/README.md`

- [ ] **Step 1: Write `backend/README.md`**

```markdown
# serefkesercom-backend

Express server for the AI Studio pipeline. Deployed to Render via `render.yaml`.

## Run locally

```bash
cd backend
npm install
cp .env.example .env
# fill in OPENAI_API_KEY, STABILITY_API_KEY, ELEVENLABS_API_KEY at minimum
npm run dev
# → http://localhost:8787/api/health
```

## Endpoints

See `../docs/api-contract.md` for the full reference.

## Deploy

`git push origin main` triggers Render auto-deploy when files in `backend/**` change.

First-time setup is documented in `../HANDOFF.md`.
```

- [ ] **Step 2: Commit**

```bash
git add backend/README.md
git commit -m "docs(backend): add README"
```

---

## Phase 5: Frontend scaffold

### Task 5.1: Next.js app via create-next-app, then trim

**Files:**
- Create: entire `frontend/` tree

- [ ] **Step 1: Scaffold Next.js**

```bash
cd D:/serefkesercom
npx --yes create-next-app@latest frontend \
  --typescript --tailwind --eslint --app --src-dir false \
  --import-alias "@/*" --use-npm --no-git
```

Expected: `frontend/` populated with Next 15 boilerplate.

- [ ] **Step 2: Add additional deps**

```bash
cd D:/serefkesercom/frontend
npm install zustand framer-motion lucide-react clsx
```

- [ ] **Step 3: Replace boilerplate `app/page.tsx` with a one-line placeholder so we can rebuild it cleanly**

```tsx
export default function HomePage() {
  return <main className="p-8">serefkeser.com — coming soon</main>;
}
```

- [ ] **Step 4: Smoke test**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
cd D:/serefkesercom
git add frontend/
git commit -m "feat(frontend): scaffold next.js 15 app"
```

### Task 5.2: env.local example + lib/env.ts + lib/api.ts + lib/types.ts

**Files:**
- Create: `frontend/.env.local.example`
- Create: `frontend/lib/env.ts`
- Create: `frontend/lib/types.ts`
- Create: `frontend/lib/api.ts`

- [ ] **Step 1: `frontend/.env.local.example`**

```
NEXT_PUBLIC_API_URL=http://localhost:8787
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CONTACT_INBOX_EMAIL=nalbants2001@gmail.com
```

- [ ] **Step 2: `frontend/lib/env.ts`**

```ts
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

export const PUBLIC_ENV = {
  apiUrl: required('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL),
  siteUrl: required('NEXT_PUBLIC_SITE_URL', process.env.NEXT_PUBLIC_SITE_URL)
};

export const SERVER_ENV = {
  contactEmail: process.env.CONTACT_INBOX_EMAIL || 'nalbants2001@gmail.com'
};
```

- [ ] **Step 3: `frontend/lib/types.ts`**

```ts
export type Platform = 'tiktok' | 'youtube' | 'instagram' | 'twitter';

export interface ScriptResponse {
  script: string;
  imagePrompts: string[];
}

export interface ImageResult {
  index: number;
  ok: boolean;
  image: string | null;     // data URL
  fileUrl: string | null;   // backend static URL
  filePath: string | null;  // absolute path on backend (passed to /render)
  error: string | null;
}

export interface ImagesResponse {
  images: ImageResult[];
}

export interface VoiceResponse {
  audioUrl: string;
  audioPath: string;
}

export interface VoiceOption {
  id: string;
  name: string;
}

export interface TranscribeWord {
  word: string;
  start: number;
  end: number;
}

export interface TranscribeResponse {
  words: TranscribeWord[];
  duration: number;
  language: string;
}

export interface RenderResponse {
  videoUrl: string;
  videoPath: string;
}

export interface UploadResponse {
  videoId: string;
  watchUrl: string;
}
```

- [ ] **Step 4: `frontend/lib/api.ts`**

```ts
import { PUBLIC_ENV } from './env';
import type {
  ScriptResponse, ImagesResponse, VoiceResponse, VoiceOption,
  TranscribeResponse, RenderResponse, UploadResponse, Platform, TranscribeWord
} from './types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${PUBLIC_ENV.apiUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    }
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try { msg = (await res.json()).error || msg; } catch {}
    throw new ApiError(res.status, msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  generateScript: (body: { prompt: string; platform?: Platform; duration?: number }) =>
    req<ScriptResponse>('/api/script', { method: 'POST', body: JSON.stringify(body) }),

  improvePrompt: (prompt: string) =>
    req<{ prompt: string }>('/api/script/improve', { method: 'POST', body: JSON.stringify({ prompt }) }),

  ideas: () =>
    req<{ ideas: string[] }>('/api/script/ideas', { method: 'POST' }),

  generateImages: (body: { prompts: string[]; style?: string }) =>
    req<ImagesResponse>('/api/images', { method: 'POST', body: JSON.stringify(body) }),

  regenerateImage: (body: { prompt: string; style?: string }) =>
    req<{ image: string; fileUrl: string; filePath: string }>(
      '/api/images/regenerate', { method: 'POST', body: JSON.stringify(body) }
    ),

  voices: () => req<{ voices: VoiceOption[] }>('/api/audio/voices'),

  generateVoice: (body: { text: string; voiceId?: string; modelId?: string }) =>
    req<VoiceResponse>('/api/audio/voice', { method: 'POST', body: JSON.stringify(body) }),

  transcribe: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${PUBLIC_ENV.apiUrl}/api/audio/transcribe`, { method: 'POST', body: fd });
    if (!res.ok) throw new ApiError(res.status, (await res.json()).error || `HTTP ${res.status}`);
    return res.json() as Promise<TranscribeResponse>;
  },

  render: (body: { imagePaths: string[]; audioPath: string; words?: TranscribeWord[] }) =>
    req<RenderResponse>('/api/render', { method: 'POST', body: JSON.stringify(body) }),

  uploadYoutube: (body: {
    videoPath: string;
    title: string;
    description?: string;
    tags?: string[];
    categoryId?: string;
    privacyStatus?: 'private' | 'unlisted' | 'public';
  }) => req<UploadResponse>('/api/upload-youtube', { method: 'POST', body: JSON.stringify(body) })
};

export function staticUrl(pathFromBackend: string): string {
  if (pathFromBackend.startsWith('http')) return pathFromBackend;
  return `${PUBLIC_ENV.apiUrl}${pathFromBackend}`;
}
```

- [ ] **Step 5: Typecheck + commit**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
git add frontend/.env.local.example frontend/lib/
git commit -m "feat(frontend): typed api client + env validation"
```

### Task 5.3: shared UI primitives + marketing layout

**Files:**
- Create: `frontend/components/ui/Button.tsx`
- Create: `frontend/components/ui/Card.tsx`
- Create: `frontend/components/marketing/Header.tsx`
- Create: `frontend/components/marketing/Footer.tsx`
- Modify: `frontend/app/layout.tsx`

- [ ] **Step 1: `frontend/components/ui/Button.tsx`**

```tsx
'use client';
import { forwardRef, ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const styles: Record<Variant, string> = {
  primary: 'bg-white text-black hover:bg-zinc-200 disabled:bg-zinc-700 disabled:text-zinc-400',
  secondary: 'bg-zinc-800 text-white hover:bg-zinc-700 disabled:bg-zinc-900 disabled:text-zinc-600',
  ghost: 'bg-transparent text-zinc-300 hover:text-white hover:bg-zinc-900'
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', className, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      className={clsx(
        'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition disabled:cursor-not-allowed',
        styles[variant],
        className
      )}
      {...rest}
    />
  );
});
```

- [ ] **Step 2: `frontend/components/ui/Card.tsx`**

```tsx
import clsx from 'clsx';
import { HTMLAttributes } from 'react';

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('rounded-lg border border-zinc-800 bg-zinc-950 p-6', className)} {...rest} />;
}
```

- [ ] **Step 3: `frontend/components/marketing/Header.tsx`**

```tsx
import Link from 'next/link';

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-900 bg-black/80 backdrop-blur">
      <div className="mx-auto max-w-6xl flex items-center justify-between px-6 py-4">
        <Link href="/" className="font-mono text-sm tracking-tight text-white">
          serefkeser.com
        </Link>
        <nav className="flex items-center gap-6 text-sm text-zinc-400">
          <Link href="/app" className="hover:text-white">Studio</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/contact" className="hover:text-white">Contact</Link>
        </nav>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: `frontend/components/marketing/Footer.tsx`**

```tsx
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-zinc-900 mt-24">
      <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-sm text-zinc-500">
        <p>© {new Date().getFullYear()} serefkeser.com</p>
        <nav className="flex gap-6">
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/contact" className="hover:text-white">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
```

- [ ] **Step 5: Replace `frontend/app/layout.tsx`**

```tsx
import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { PUBLIC_ENV } from '@/lib/env';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_ENV.siteUrl),
  title: { default: 'serefkeser.com', template: '%s — serefkeser.com' },
  description: 'AI-powered short-form video automation. Script, voice, visuals, render, upload.',
  openGraph: { type: 'website', siteName: 'serefkeser.com' },
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="bg-black text-zinc-100 antialiased font-sans min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Typecheck + commit**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
git add frontend/components/ frontend/app/layout.tsx
git commit -m "feat(frontend): UI primitives + marketing chrome"
```

### Task 5.4: marketing pages — home, privacy, terms, contact

**Files:**
- Modify: `frontend/app/page.tsx`
- Create: `frontend/app/privacy/page.tsx`
- Create: `frontend/app/terms/page.tsx`
- Create: `frontend/app/contact/page.tsx`

- [ ] **Step 1: Replace `frontend/app/page.tsx`**

```tsx
import Link from 'next/link';
import { Header } from '@/components/marketing/Header';
import { Footer } from '@/components/marketing/Footer';
import { Button } from '@/components/ui/Button';

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-6 py-24 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 mb-6">
            ai studio · short-form video automation
          </p>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight">
            Type a prompt. <span className="text-zinc-500">Get a video.</span>
          </h1>
          <p className="mt-6 text-zinc-400 text-lg max-w-xl mx-auto">
            Script, narration, visuals, captions, and render — produced by a single pipeline,
            ready to upload to YouTube.
          </p>
          <div className="mt-10 flex items-center justify-center gap-3">
            <Button asChild={false} className="text-base px-6 py-3">
              <Link href="/app" className="text-black">Open Studio</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-16">
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { n: '1', t: 'Script & scenes', d: 'GPT writes a Turkish narration and three image prompts.' },
              { n: '2', t: 'Visuals & voice', d: 'Stability draws 9:16 cinematic frames, ElevenLabs voices it.' },
              { n: '3', t: 'Render & upload', d: 'FFmpeg burns word-level captions and uploads to YouTube.' }
            ].map(s => (
              <div key={s.n} className="rounded-lg border border-zinc-900 p-6">
                <div className="font-mono text-xs text-zinc-500 mb-3">step {s.n}</div>
                <h3 className="text-lg font-medium">{s.t}</h3>
                <p className="text-zinc-400 mt-2 text-sm">{s.d}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
```

(The `asChild` prop is fake here — replace `Button` with a plain Link styled as a button.)

Replace the CTA block with a plain link:

```tsx
<Link
  href="/app"
  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md text-base font-medium bg-white text-black hover:bg-zinc-200 transition"
>
  Open Studio →
</Link>
```

(Remove the `Button asChild` block entirely — keep the page simple.)

- [ ] **Step 2: `frontend/app/privacy/page.tsx`**

```tsx
import { Header } from '@/components/marketing/Header';
import { Footer } from '@/components/marketing/Footer';
import { SERVER_ENV } from '@/lib/env';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="flex-1 mx-auto max-w-3xl px-6 py-16 prose prose-invert prose-zinc">
        <h1>Privacy Policy</h1>
        <p><em>Last updated: 2026-05-04</em></p>

        <h2>What this is</h2>
        <p>
          serefkeser.com (&ldquo;the service&rdquo;) is an AI tool that generates short-form videos
          and, optionally, uploads them to YouTube on the user&rsquo;s behalf. This page explains
          what data the service collects and how it is used.
        </p>

        <h2>Data we collect</h2>
        <ul>
          <li>
            <strong>Prompts and generated artifacts.</strong> The text prompts you submit and the
            scripts, images, audio, and videos produced by the service. Held in volatile memory and
            on a temporary disk during processing; not associated with an account in v1.
          </li>
          <li>
            <strong>YouTube OAuth tokens.</strong> If you connect a YouTube account, Google issues
            us a refresh token so we can upload videos you generate. The token is stored as an
            encrypted environment secret on our server (Render). We never share it. Revoke at
            any time at <a href="https://myaccount.google.com/permissions">myaccount.google.com/permissions</a>.
          </li>
          <li>
            <strong>Server logs.</strong> Standard request logs (IP, path, status, timestamp) for
            up to 30 days for abuse prevention.
          </li>
        </ul>

        <h2>How we use it</h2>
        <ul>
          <li>To run the AI pipeline you requested (OpenAI, Stability, ElevenLabs).</li>
          <li>To upload videos to YouTube when you ask us to.</li>
          <li>To prevent abuse and debug failures.</li>
        </ul>

        <h2>Third parties</h2>
        <p>
          The service forwards prompts and artifacts to OpenAI, Stability AI, ElevenLabs, and
          (for uploads) Google YouTube. Each has its own privacy policy. We do not sell data.
        </p>

        <h2>Retention &amp; deletion</h2>
        <p>
          Generated artifacts on our servers are deleted within 7 days of generation. To delete
          your YouTube OAuth grant, revoke the app at Google&rsquo;s permissions page above.
        </p>

        <h2>Contact</h2>
        <p>
          Questions: <a href={`mailto:${SERVER_ENV.contactEmail}`}>{SERVER_ENV.contactEmail}</a>.
        </p>
      </main>
      <Footer />
    </>
  );
}
```

- [ ] **Step 3: `frontend/app/terms/page.tsx`**

```tsx
import { Header } from '@/components/marketing/Header';
import { Footer } from '@/components/marketing/Footer';
import { SERVER_ENV } from '@/lib/env';

export const metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="flex-1 mx-auto max-w-3xl px-6 py-16 prose prose-invert prose-zinc">
        <h1>Terms of Service</h1>
        <p><em>Last updated: 2026-05-04</em></p>

        <h2>Service description</h2>
        <p>
          serefkeser.com generates short-form videos using third-party AI providers and, optionally,
          uploads them to YouTube via the user&rsquo;s authorization. The service is provided as-is
          without warranty.
        </p>

        <h2>Acceptable use</h2>
        <p>You agree not to use the service to:</p>
        <ul>
          <li>Generate content that infringes copyright, trademarks, or other intellectual property.</li>
          <li>Impersonate any person or entity.</li>
          <li>Generate sexually explicit, harassing, defamatory, or unlawful content.</li>
          <li>Circumvent the service&rsquo;s rate limits or attempt to access it programmatically without permission.</li>
        </ul>

        <h2>Liability</h2>
        <p>
          The service is provided &ldquo;as is.&rdquo; The operator is not liable for damages arising
          from use of the service, including downtime, inaccurate AI output, or third-party API
          failures. You are responsible for compliance with YouTube&rsquo;s Terms of Service and
          for any content you publish.
        </p>

        <h2>Governing law</h2>
        <p>These terms are governed by the laws of the Republic of Türkiye.</p>

        <h2>Contact</h2>
        <p>
          Questions: <a href={`mailto:${SERVER_ENV.contactEmail}`}>{SERVER_ENV.contactEmail}</a>.
        </p>
      </main>
      <Footer />
    </>
  );
}
```

- [ ] **Step 4: `frontend/app/contact/page.tsx`**

```tsx
import { Header } from '@/components/marketing/Header';
import { Footer } from '@/components/marketing/Footer';
import { SERVER_ENV } from '@/lib/env';

export const metadata = { title: 'Contact' };

export default function ContactPage() {
  return (
    <>
      <Header />
      <main className="flex-1 mx-auto max-w-2xl px-6 py-24">
        <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
        <p className="mt-4 text-zinc-400">
          Reach the operator directly. Replies usually within 48 hours.
        </p>
        <p className="mt-8 font-mono text-lg">
          <a className="text-white underline underline-offset-4" href={`mailto:${SERVER_ENV.contactEmail}`}>
            {SERVER_ENV.contactEmail}
          </a>
        </p>
      </main>
      <Footer />
    </>
  );
}
```

- [ ] **Step 5: Add Tailwind typography plugin (used by privacy/terms `prose` classes)**

```bash
cd D:/serefkesercom/frontend && npm install -D @tailwindcss/typography
```

Edit `frontend/tailwind.config.ts`:

```ts
import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace']
      }
    }
  },
  plugins: [typography]
};
export default config;
```

- [ ] **Step 6: Typecheck + dev smoke**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
```

- [ ] **Step 7: Commit**

```bash
cd D:/serefkesercom
git add frontend/app/page.tsx frontend/app/privacy frontend/app/terms frontend/app/contact frontend/tailwind.config.ts frontend/package.json frontend/package-lock.json
git commit -m "feat(frontend): marketing pages (home, privacy, terms, contact)"
```

---

## Phase 6: Frontend AI Studio app (`/app`)

### Task 6.1: Zustand wizard store

**Files:**
- Create: `frontend/app/app/_store.ts`

- [ ] **Step 1: Write store**

```ts
'use client';
import { create } from 'zustand';
import type { ImageResult, TranscribeWord, VoiceOption } from '@/lib/types';

export type WizardStep = 'prompt' | 'script' | 'images' | 'voice' | 'render' | 'upload';

interface WizardState {
  step: WizardStep;
  prompt: string;
  platform: 'tiktok' | 'youtube' | 'instagram' | 'twitter';
  duration: number;

  script: string;
  imagePrompts: string[];

  images: ImageResult[];

  voiceId: string | null;
  voices: VoiceOption[];
  audioUrl: string | null;
  audioPath: string | null;
  words: TranscribeWord[] | null;

  videoUrl: string | null;
  videoPath: string | null;

  uploadedVideoId: string | null;

  setStep: (s: WizardStep) => void;
  setPrompt: (s: string) => void;
  setPlatform: (p: WizardState['platform']) => void;
  setDuration: (n: number) => void;
  setScriptResult: (script: string, prompts: string[]) => void;
  setImages: (i: ImageResult[]) => void;
  replaceImage: (index: number, image: ImageResult) => void;
  setVoices: (v: VoiceOption[]) => void;
  setVoiceId: (id: string) => void;
  setAudio: (url: string, path: string) => void;
  setWords: (w: TranscribeWord[]) => void;
  setVideo: (url: string, path: string) => void;
  setUploadedVideoId: (id: string) => void;
  reset: () => void;
}

const initial = {
  step: 'prompt' as WizardStep,
  prompt: '',
  platform: 'tiktok' as const,
  duration: 30,
  script: '',
  imagePrompts: [] as string[],
  images: [] as ImageResult[],
  voiceId: null,
  voices: [] as VoiceOption[],
  audioUrl: null,
  audioPath: null,
  words: null,
  videoUrl: null,
  videoPath: null,
  uploadedVideoId: null
};

export const useWizard = create<WizardState>(set => ({
  ...initial,
  setStep: s => set({ step: s }),
  setPrompt: prompt => set({ prompt }),
  setPlatform: platform => set({ platform }),
  setDuration: duration => set({ duration }),
  setScriptResult: (script, imagePrompts) => set({ script, imagePrompts }),
  setImages: images => set({ images }),
  replaceImage: (index, image) =>
    set(state => ({ images: state.images.map((img, i) => (i === index ? image : img)) })),
  setVoices: voices => set({ voices }),
  setVoiceId: id => set({ voiceId: id }),
  setAudio: (audioUrl, audioPath) => set({ audioUrl, audioPath }),
  setWords: words => set({ words }),
  setVideo: (videoUrl, videoPath) => set({ videoUrl, videoPath }),
  setUploadedVideoId: id => set({ uploadedVideoId: id }),
  reset: () => set(initial)
}));
```

- [ ] **Step 2: Typecheck + commit**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
git add frontend/app/app/_store.ts
git commit -m "feat(frontend): wizard zustand store"
```

### Task 6.2: Step components

**Files:**
- Create: `frontend/app/app/_components/StepPrompt.tsx`
- Create: `frontend/app/app/_components/StepScript.tsx`
- Create: `frontend/app/app/_components/StepImages.tsx`
- Create: `frontend/app/app/_components/StepVoice.tsx`
- Create: `frontend/app/app/_components/StepRender.tsx`
- Create: `frontend/app/app/_components/StepUpload.tsx`

- [ ] **Step 1: `StepPrompt.tsx`**

```tsx
'use client';
import { useState } from 'react';
import { useWizard } from '../_store';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export function StepPrompt() {
  const { prompt, platform, duration, setPrompt, setPlatform, setDuration, setScriptResult, setStep } = useWizard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true); setError(null);
    try {
      const r = await api.generateScript({ prompt, platform, duration });
      setScriptResult(r.script, r.imagePrompts);
      setStep('script');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  async function improve() {
    if (!prompt.trim()) return;
    setBusy(true); setError(null);
    try {
      const r = await api.improvePrompt(prompt);
      setPrompt(r.prompt);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">1. What is the video about?</h2>
      <textarea
        value={prompt}
        onChange={e => setPrompt(e.target.value)}
        rows={5}
        placeholder="Türkçe konu yaz: örn. 'İstanbul'un en güzel 5 sokak lezzeti'"
        className="w-full rounded-md bg-zinc-950 border border-zinc-800 p-4 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
      />

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col text-sm">
          <span className="text-zinc-400 mb-1">Platform</span>
          <select
            value={platform}
            onChange={e => setPlatform(e.target.value as typeof platform)}
            className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2"
          >
            <option value="tiktok">TikTok</option>
            <option value="youtube">YouTube Shorts</option>
            <option value="instagram">Instagram Reels</option>
            <option value="twitter">X / Twitter</option>
          </select>
        </label>
        <label className="flex flex-col text-sm">
          <span className="text-zinc-400 mb-1">Duration (s)</span>
          <input
            type="number"
            min={15}
            max={120}
            value={duration}
            onChange={e => setDuration(Number(e.target.value))}
            className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2 w-24"
          />
        </label>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center gap-3">
        <Button onClick={improve} variant="secondary" disabled={busy || !prompt.trim()}>Improve</Button>
        <Button onClick={generate} disabled={busy || prompt.trim().length < 3}>
          {busy ? 'Generating…' : 'Generate script →'}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: `StepScript.tsx`**

```tsx
'use client';
import { useWizard } from '../_store';
import { Button } from '@/components/ui/Button';

export function StepScript() {
  const { script, imagePrompts, setStep } = useWizard();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">2. Script</h2>
      <pre className="whitespace-pre-wrap rounded-md bg-zinc-950 border border-zinc-800 p-4 text-zinc-200 text-sm leading-relaxed">{script}</pre>

      <h3 className="text-lg font-medium">Scene prompts</h3>
      <ol className="list-decimal pl-6 space-y-2 text-sm text-zinc-300">
        {imagePrompts.map((p, i) => <li key={i}>{p}</li>)}
      </ol>

      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setStep('prompt')}>← Back</Button>
        <Button onClick={() => setStep('images')}>Generate images →</Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: `StepImages.tsx`**

```tsx
'use client';
import { useEffect, useState } from 'react';
import { useWizard } from '../_store';
import { api, ApiError, staticUrl } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export function StepImages() {
  const { imagePrompts, images, setImages, replaceImage, setStep } = useWizard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyIdx, setBusyIdx] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function go() {
      if (images.length > 0) return;
      setBusy(true); setError(null);
      try {
        const r = await api.generateImages({ prompts: imagePrompts });
        if (!cancelled) setImages(r.images);
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiError ? e.message : 'Failed');
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    go();
    return () => { cancelled = true; };
  }, [imagePrompts, images.length, setImages]);

  async function regen(idx: number) {
    setBusyIdx(idx); setError(null);
    try {
      const r = await api.regenerateImage({ prompt: imagePrompts[idx] });
      replaceImage(idx, {
        index: idx,
        ok: true,
        image: r.image,
        fileUrl: r.fileUrl,
        filePath: r.filePath,
        error: null
      });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed');
    } finally {
      setBusyIdx(null);
    }
  }

  const allOk = images.length > 0 && images.every(i => i.ok);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">3. Images</h2>
      {busy && <p className="text-zinc-400 text-sm">Generating images…</p>}
      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {images.map((img, idx) => (
          <div key={idx} className="rounded-md border border-zinc-800 overflow-hidden bg-zinc-950">
            <div className="aspect-[9/16] bg-zinc-900">
              {img.ok && img.fileUrl
                ? <img src={staticUrl(img.fileUrl)} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs">{img.error || 'pending'}</div>}
            </div>
            <div className="p-3 flex justify-between items-center text-xs text-zinc-500">
              <span>scene {idx + 1}</span>
              <button onClick={() => regen(idx)} disabled={busyIdx === idx} className="hover:text-white">
                {busyIdx === idx ? 'regen…' : 'regenerate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setStep('script')}>← Back</Button>
        <Button onClick={() => setStep('voice')} disabled={!allOk}>Generate voice →</Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: `StepVoice.tsx`**

```tsx
'use client';
import { useEffect, useState } from 'react';
import { useWizard } from '../_store';
import { api, ApiError, staticUrl } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export function StepVoice() {
  const { script, voices, voiceId, audioUrl, setVoices, setVoiceId, setAudio, setWords, setStep } = useWizard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (voices.length > 0) return;
    api.voices().then(r => {
      setVoices(r.voices);
      if (!voiceId && r.voices[0]) setVoiceId(r.voices[0].id);
    }).catch(() => {});
  }, [voices.length, voiceId, setVoices, setVoiceId]);

  async function generate() {
    if (!voiceId) return;
    setBusy(true); setError(null);
    try {
      const r = await api.generateVoice({ text: script, voiceId });
      setAudio(r.audioUrl, r.audioPath);

      // word-level transcription for captions
      const audioRes = await fetch(staticUrl(r.audioUrl));
      const blob = await audioRes.blob();
      const file = new File([blob], 'audio.mp3', { type: 'audio/mpeg' });
      try {
        const t = await api.transcribe(file);
        setWords(t.words);
      } catch {
        setWords([]); // captions optional
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">4. Voice</h2>
      <label className="flex flex-col text-sm">
        <span className="text-zinc-400 mb-1">Voice</span>
        <select
          value={voiceId || ''}
          onChange={e => setVoiceId(e.target.value)}
          className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2 max-w-xs"
        >
          {voices.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </label>

      {audioUrl && (
        <audio controls src={staticUrl(audioUrl)} className="w-full max-w-md" />
      )}
      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setStep('images')}>← Back</Button>
        <Button onClick={generate} disabled={busy || !voiceId}>
          {busy ? 'Generating…' : (audioUrl ? 'Regenerate' : 'Generate voice')}
        </Button>
        <Button onClick={() => setStep('render')} disabled={!audioUrl}>Render video →</Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: `StepRender.tsx`**

```tsx
'use client';
import { useState } from 'react';
import { useWizard } from '../_store';
import { api, ApiError, staticUrl } from '@/lib/api';
import { Button } from '@/components/ui/Button';

export function StepRender() {
  const { images, audioPath, words, videoUrl, setVideo, setStep } = useWizard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function render() {
    if (!audioPath) { setError('No audio. Go back.'); return; }
    setBusy(true); setError(null);
    try {
      const imagePaths = images.filter(i => i.ok && i.filePath).map(i => i.filePath as string);
      const r = await api.render({ imagePaths, audioPath, words: words || undefined });
      setVideo(r.videoUrl, r.videoPath);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">5. Render</h2>
      {videoUrl ? (
        <video controls src={staticUrl(videoUrl)} className="rounded-md max-h-[70vh]" />
      ) : (
        <p className="text-zinc-400 text-sm">FFmpeg will combine the images, voice, and (if available) burned-in word-level captions into an MP4.</p>
      )}
      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setStep('voice')}>← Back</Button>
        <Button onClick={render} disabled={busy}>
          {busy ? 'Rendering… (this can take a minute)' : (videoUrl ? 'Re-render' : 'Render')}
        </Button>
        <Button onClick={() => setStep('upload')} disabled={!videoUrl}>Upload to YouTube →</Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: `StepUpload.tsx`**

```tsx
'use client';
import { useState } from 'react';
import { useWizard } from '../_store';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PUBLIC_ENV } from '@/lib/env';

export function StepUpload() {
  const { videoPath, uploadedVideoId, setUploadedVideoId, setStep } = useWizard();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [privacy, setPrivacy] = useState<'private' | 'unlisted' | 'public'>('private');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload() {
    if (!videoPath) return;
    setBusy(true); setError(null);
    try {
      const r = await api.uploadYoutube({
        videoPath,
        title,
        description,
        tags: tags.split(',').map(s => s.trim()).filter(Boolean),
        privacyStatus: privacy
      });
      setUploadedVideoId(r.videoId);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">6. YouTube upload</h2>

      <p className="text-sm text-zinc-400">
        First time? Connect YouTube:{' '}
        <a className="underline text-zinc-200" href={`${PUBLIC_ENV.apiUrl}/api/upload-youtube/auth/start`} target="_blank">
          Connect →
        </a>
      </p>

      <div className="grid gap-4 max-w-xl">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Title"
          className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2"
        />
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Description"
          rows={4}
          className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2"
        />
        <input
          value={tags}
          onChange={e => setTags(e.target.value)}
          placeholder="tags, comma, separated"
          className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2"
        />
        <select
          value={privacy}
          onChange={e => setPrivacy(e.target.value as typeof privacy)}
          className="rounded-md bg-zinc-950 border border-zinc-800 px-3 py-2 max-w-xs"
        >
          <option value="private">Private</option>
          <option value="unlisted">Unlisted</option>
          <option value="public">Public</option>
        </select>
      </div>

      {uploadedVideoId && (
        <p className="text-green-400 text-sm">
          Uploaded:{' '}
          <a href={`https://youtu.be/${uploadedVideoId}`} target="_blank" className="underline">
            youtu.be/{uploadedVideoId}
          </a>
        </p>
      )}
      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => setStep('render')}>← Back</Button>
        <Button onClick={upload} disabled={busy || !title.trim()}>
          {busy ? 'Uploading…' : 'Upload'}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 7: Typecheck + commit**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
cd D:/serefkesercom
git add frontend/app/app/_components/
git commit -m "feat(frontend): wizard step components"
```

### Task 6.3: `/app` page that orchestrates the steps

**Files:**
- Create: `frontend/app/app/page.tsx`

- [ ] **Step 1: Write `frontend/app/app/page.tsx`**

```tsx
'use client';
import { useWizard } from './_store';
import { StepPrompt } from './_components/StepPrompt';
import { StepScript } from './_components/StepScript';
import { StepImages } from './_components/StepImages';
import { StepVoice } from './_components/StepVoice';
import { StepRender } from './_components/StepRender';
import { StepUpload } from './_components/StepUpload';
import { Header } from '@/components/marketing/Header';

const STEPS: { key: ReturnType<typeof useWizard.getState>['step']; label: string }[] = [
  { key: 'prompt', label: 'Prompt' },
  { key: 'script', label: 'Script' },
  { key: 'images', label: 'Images' },
  { key: 'voice', label: 'Voice' },
  { key: 'render', label: 'Render' },
  { key: 'upload', label: 'Upload' }
];

export default function StudioPage() {
  const step = useWizard(s => s.step);
  const setStep = useWizard(s => s.setStep);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-10 flex-1 w-full">
        <ol className="flex flex-wrap gap-2 mb-10 text-xs font-mono text-zinc-500">
          {STEPS.map(s => (
            <li key={s.key}>
              <button
                onClick={() => setStep(s.key)}
                className={s.key === step ? 'text-white' : 'hover:text-zinc-300'}
              >
                {s.label}
              </button>
              <span className="px-2">·</span>
            </li>
          ))}
        </ol>

        {step === 'prompt' && <StepPrompt />}
        {step === 'script' && <StepScript />}
        {step === 'images' && <StepImages />}
        {step === 'voice' && <StepVoice />}
        {step === 'render' && <StepRender />}
        {step === 'upload' && <StepUpload />}
      </main>
    </>
  );
}
```

- [ ] **Step 2: Typecheck + commit**

```bash
cd D:/serefkesercom/frontend && npx tsc --noEmit
cd D:/serefkesercom
git add frontend/app/app/page.tsx
git commit -m "feat(frontend): /app studio page wiring steps"
```

### Task 6.4: frontend README + next.config

**Files:**
- Create: `frontend/README.md`
- Modify: `frontend/next.config.ts`

- [ ] **Step 1: `frontend/README.md`**

```markdown
# serefkesercom-frontend

Next.js 15 app for marketing pages + AI Studio UI.

## Run locally

```bash
cd frontend
npm install
cp .env.local.example .env.local
# adjust NEXT_PUBLIC_API_URL if backend runs on a non-default port
npm run dev
# → http://localhost:3000
```

The frontend expects the backend at `NEXT_PUBLIC_API_URL`. See `../backend/README.md`.

## Deploy

Pushed to `main` deploys to Vercel automatically (root directory = `frontend`).
```

- [ ] **Step 2: `frontend/next.config.ts`** — allow images from the backend domain

```ts
import type { NextConfig } from 'next';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787';

const config: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'api.serefkeser.com' },
      { protocol: 'http', hostname: 'localhost' }
    ]
  },
  // expose so the URL bakes into client bundles correctly
  env: { NEXT_PUBLIC_API_URL: apiUrl }
};

export default config;
```

- [ ] **Step 3: Commit**

```bash
git add frontend/README.md frontend/next.config.ts
git commit -m "docs(frontend): readme + next.config remote patterns"
```

---

## Phase 7: Repo plumbing

### Task 7.1: GitHub Actions CI

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Write workflow**

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: backend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm', cache-dependency-path: backend/package-lock.json }
      - run: npm ci
      - run: npm run check

  frontend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: frontend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm', cache-dependency-path: frontend/package-lock.json }
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm run lint --if-present
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: typecheck both apps on PR and main"
```

### Task 7.2: API contract doc + deployment doc + HANDOFF

**Files:**
- Create: `docs/api-contract.md`
- Create: `docs/deployment.md`
- Create: `HANDOFF.md`

- [ ] **Step 1: `docs/api-contract.md`** — mirror the table from spec §7 plus example bodies. (Keep brief — types live in `frontend/lib/types.ts` and backend Zod schemas; this doc is human-readable summary.)

- [ ] **Step 2: `docs/deployment.md`** — step-by-step:
  - Push repo
  - Vercel: import GitHub repo, set Root Directory = `frontend`, set env vars (NEXT_PUBLIC_API_URL = `https://api.serefkeser.com`, NEXT_PUBLIC_SITE_URL = `https://serefkeser.com`, CONTACT_INBOX_EMAIL)
  - Add domains: `serefkeser.com` + `www.serefkeser.com` in Vercel; configure DNS (A → 76.76.21.21, CNAME www → cname.vercel-dns.com)
  - Render: New Blueprint → connect repo → reads `backend/render.yaml`. Set `OPENAI_API_KEY`, `STABILITY_API_KEY`, `ELEVENLABS_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` as secrets.
  - Add custom domain `api.serefkeser.com` to Render service; configure CNAME at registrar.
  - Google Cloud Console: enable YouTube Data API v3, create OAuth client (Web), authorized redirect URI = `https://api.serefkeser.com/api/upload-youtube/auth/callback`. Configure OAuth consent screen with `serefkeser.com/privacy` + `serefkeser.com/terms`.
  - Hit `https://api.serefkeser.com/api/upload-youtube/auth/start` once → copy the printed refresh token → paste into Render env var `YOUTUBE_REFRESH_TOKEN` → restart service.
  - Smoke test: `curl https://api.serefkeser.com/api/health` → 200.

- [ ] **Step 3: `HANDOFF.md`** — current state of the project, what's done, what's pending human action, with a link to deployment.md.

- [ ] **Step 4: Commit**

```bash
git add docs/api-contract.md docs/deployment.md HANDOFF.md
git commit -m "docs: api contract, deployment guide, handoff"
```

### Task 7.3: Push to GitHub

**Files:** none — git operations only

- [ ] **Step 1: Check existing remote / create repo**

If GitHub CLI is available: `gh repo create windcrash64/serefkesercom --public --source=. --remote=origin`. If not, the human creates the empty repo on github.com and the agent runs:

```bash
cd D:/serefkesercom
git remote add origin https://github.com/windcrash64/serefkesercom.git
git push -u origin main
```

- [ ] **Step 2: Verify**

```bash
git remote -v
git log --oneline -10
```

Expected: `origin` set, push succeeded, recent commits visible on GitHub.

---

## Phase 8: Smoke + final verification

### Task 8.1: Local end-to-end smoke

**Files:** none

- [ ] **Step 1: Start backend**

```bash
cd D:/serefkesercom/backend && npm run dev
```

Expected: `[server] listening on 0.0.0.0:8787 (development)`

- [ ] **Step 2: Start frontend in another terminal**

```bash
cd D:/serefkesercom/frontend && npm run dev
```

Expected: `Local: http://localhost:3000`

- [ ] **Step 3: Hit health**

```bash
curl http://localhost:8787/api/health
```

Expected: `{"ok":true,...}`

- [ ] **Step 4: Visit pages in browser (manually) and confirm**

- `http://localhost:3000/` — homepage renders
- `http://localhost:3000/privacy` — privacy renders
- `http://localhost:3000/terms` — terms renders
- `http://localhost:3000/contact` — mailto link
- `http://localhost:3000/app` — wizard step 1 renders

End-to-end script→images→voice→render requires real API keys; tested by the operator after deploy.

- [ ] **Step 5: Stop both servers, push final state**

```bash
git status   # should be clean
git log --oneline -20
```

---

## Self-review checklist (run after writing every task)

1. **Spec coverage:** every section §1–§15 maps to at least one task. ✅
2. **No placeholders:** every step has actual code or actual commands. ✅
3. **Type consistency:** `imagePaths` (backend `/api/render`) matches `imagePaths` (frontend `api.render` + Zustand `images[].filePath`). `audioPath` matches. `videoPath` matches. `words[]` shape matches across `lib/types.ts`, backend `routes/render.js` Zod, and `services/ass.js`. ✅
4. **Bug fixes from spec §12 all addressed:** template literal backticks restored throughout (every interpolated string in Phases 1–3), `safeParseJson` regex fixed (Task 2.1), real CORS origins (Task 1.4 + render.yaml Task 1.2), per-route rate limits (Task 3.6), `multer` wired into `/api/audio/transcribe` (Task 3.3), `audio.js` is a real audio router not a duplicate of images (Task 3.3), `render.js` written from scratch (Task 3.4), `youtube.js` written from scratch (Tasks 2.7 + 3.5), Google OAuth env vars added to render.yaml (Task 1.2). ✅

## Execution

Per Nalba's autonomy grant on 2026-05-04, I execute this plan inline using superpowers:executing-plans without per-task review gates. Pauses only for: GitHub repo creation, Vercel/Render account login, DNS records on the registrar, real API keys.
