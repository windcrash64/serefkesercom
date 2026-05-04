# serefkeser.com — Design Spec

**Date:** 2026-05-04
**Owner:** Nalba (frontend / product), Baha (backend / infra), Claude (executor)
**Repo:** `windcrash64/serefkesercom` → `D:\serefkesercom\`
**Mode:** Autonomous execution approved by Nalba on 2026-05-04.

> **Historical note:** §1 below says "Next.js 15." During execution we adopted the Vite + React 18 + Firebase implementation the project author had already shipped in `AI-Studio-Setup.ps1`. Marketing pages were layered on top via `react-router-dom` instead of file-based routing. Domain plan, deploy targets, and API contract are unchanged. The as-built is what's in the repo; this spec stays as the original planning artifact.

---

## 1. What this is

`serefkeser.com` is the public web presence + working app for an AI-powered short-form video automation tool ("AI Studio"). The site has two jobs:

1. **Marketing + verification surface.** A real homepage, privacy policy, terms, and contact page. This satisfies YouTube Data API verification, Google OAuth consent screen requirements, and gives the project a credible front door.
2. **The product itself.** A `/app` route where a user types a prompt and the system produces: a Turkish narration script + 3 English image prompts (OpenAI), three 9:16 cinematic images (Stability), MP3 narration (ElevenLabs), word-level captions (Whisper), a rendered MP4 (FFmpeg), and an optional YouTube upload.

Both live under one domain. The frontend is a Next.js 15 app on Vercel. The backend is a long-running Express server on Render that owns FFmpeg, file I/O, and the third-party API calls.

## 2. Why a monorepo

One repo (`windcrash64/serefkesercom`) with `frontend/` and `backend/` directories.

- The pasted `render.yaml` already assumes `rootDir: backend`, so this matches the original intent.
- Vercel project sets "Root Directory" to `frontend/` — Vercel only builds when files in that subtree change.
- Render's `rootDir: backend` means it only deploys when backend changes (or `render.yaml` itself).
- Atomic commits: a change to the API contract and the client that consumes it ship in one PR.
- One issue tracker, one HANDOFF.md, one set of docs.

The cost is that each app needs its own `package.json` and its own `node_modules`. Acceptable.

## 3. Domain & DNS

| Host | Points to | Purpose |
|---|---|---|
| `serefkeser.com` (apex) | Vercel A/AAAA records (76.76.21.21) | Marketing + app frontend |
| `www.serefkeser.com` | CNAME → `cname.vercel-dns.com` | 308 redirect to apex (Vercel auto) |
| `api.serefkeser.com` | CNAME → Render's external hostname | Express backend |

Why `api.serefkeser.com` instead of `*.onrender.com`: the frontend's API base URL stays on our domain forever, so swapping hosts later is a DNS change, not a code change. Cleaner CORS, cleaner OAuth callback URLs, professional surface.

## 4. Repo layout

```
D:\serefkesercom\
├── .github\
│   └── workflows\
│       └── ci.yml                  # lint + typecheck both apps on PR
├── frontend\                       # Vercel rootDir
│   ├── app\
│   │   ├── layout.tsx              # shared shell, fonts, metadata
│   │   ├── page.tsx                # / — marketing homepage
│   │   ├── privacy\page.tsx        # /privacy — required for YouTube API verification
│   │   ├── terms\page.tsx          # /terms
│   │   ├── contact\page.tsx        # /contact
│   │   ├── app\                    # /app — the AI Studio UI
│   │   │   ├── page.tsx            # wizard: prompt → review → render → upload
│   │   │   └── _components\       # StepPrompt, StepImages, StepVoice, StepRender, StepUpload
│   │   └── api\
│   │       └── auth\youtube\
│   │           ├── start\route.ts  # GET → redirects to Google OAuth
│   │           └── callback\route.ts # GET ?code= → exchanges, stores tokens server-side via backend
│   ├── components\                 # shared UI primitives
│   ├── lib\
│   │   ├── api.ts                  # typed fetch client for api.serefkeser.com
│   │   └── env.ts                  # validates NEXT_PUBLIC_* + server env at boot
│   ├── public\
│   ├── tailwind.config.ts
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   └── .env.local.example
├── backend\                        # Render rootDir
│   ├── src\
│   │   ├── server.js
│   │   ├── routes\
│   │   │   ├── script.js
│   │   │   ├── images.js
│   │   │   ├── audio.js
│   │   │   ├── render.js
│   │   │   └── youtube.js
│   │   ├── services\
│   │   │   ├── openai.js
│   │   │   ├── stability.js
│   │   │   ├── elevenlabs.js
│   │   │   ├── whisper.js
│   │   │   ├── ass.js              # subtitle generation (.ass format)
│   │   │   ├── ffmpeg.js           # render orchestration
│   │   │   └── youtube.js          # googleapis wrapper
│   │   └── middleware\
│   │       └── errorHandler.js
│   ├── render.yaml
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
├── docs\
│   ├── superpowers\specs\2026-05-04-serefkesercom-design.md   # this file
│   ├── deployment.md               # how to deploy + rotate secrets
│   └── api-contract.md             # request/response shapes both sides agree on
├── .gitignore                      # root-level (covers env, node_modules, OS files)
├── README.md
└── HANDOFF.md
```

## 5. Marketing pages (required for YouTube API verification)

YouTube Data API v3 verification requires a public homepage, a privacy policy, and a terms-of-service page that matches the OAuth consent screen. Without these, the project is stuck in "Testing" mode and OAuth tokens expire after 7 days.

| Page | Purpose | Critical content |
|---|---|---|
| `/` | Hero, what the product does, three-step demo, CTA to `/app` | Product name, tagline, screenshot of the app, one paragraph "what we do with your YouTube data" link to /privacy |
| `/privacy` | Required by Google | What data we collect (Google account email, YouTube upload scope token), how we use it (only to upload videos the user generates), retention (tokens stored encrypted, deletable on request), contact email, last-updated date |
| `/terms` | Required by Google | Service description, acceptable use (no copyright violation, no impersonation), liability disclaimer, governing law (Turkey), contact email |
| `/contact` | Real human-reachable channel | Direct `mailto:` link to `CONTACT_INBOX_EMAIL`, no form / no SMTP in v1 (form-with-SMTP can be added later via Resend if volume warrants) |

Design: simple, dark, monospace-leaning. Not a SaaS sales page — closer to a developer tool homepage. Hero = the actual prompt-input box from `/app` rendered statically, so the homepage shows the product instead of describing it.

## 6. App UI flow (`/app`)

A single-page wizard with five linear steps. State is held in a Zustand store; the URL doesn't change between steps but the active step is `?step=N` so refresh recovers position.

```
1. Prompt           → POST /api/script           → { script, imagePrompts[] }
2. Images           → POST /api/images           → 3 base64 images (with regenerate button per slot)
3. Voice            → POST /api/audio/voice      → MP3 URL + duration
4. Render           → POST /api/render            → MP4 URL (with subtitles, ducked music optional)
5. Upload (opt.)   → POST /api/upload-youtube   → { videoId, url }
```

Between each step the user sees the artifact, can edit the upstream input (e.g. tweak the script before generating images), and can re-run only the affected steps. State is local — nothing is persisted to a DB in v1. If the tab closes mid-render, the work is lost. A "save .json project" / "load .json project" button keeps things recoverable without backend storage.

**Why no DB in v1:** scope. Adding Postgres + auth doubles the surface area and the "verification site" goal doesn't need it. We can add Supabase later if we want logged-in users, project history, or pay-walled credits.

## 7. API contract (frontend ↔ backend)

Documented in `docs/api-contract.md`. Summary:

| Method | Path | Body | 200 response |
|---|---|---|---|
| GET | `/api/health` | — | `{ ok: true, env, time }` |
| POST | `/api/script` | `{ prompt, platform?, duration? }` | `{ script, imagePrompts: string[] }` |
| POST | `/api/script/improve` | `{ prompt }` | `{ prompt }` |
| POST | `/api/script/ideas` | — | `{ ideas: string[] }` |
| POST | `/api/images` | `{ prompts: string[], style? }` | `{ images: { index, ok, image, fileUrl, error }[] }` |
| POST | `/api/images/regenerate` | `{ prompt, style? }` | `{ image, fileUrl }` |
| POST | `/api/audio/voice` | `{ text, voiceId?, modelId? }` | `{ audioUrl, duration }` |
| POST | `/api/audio/transcribe` | multipart `file` | `{ words: [{word,start,end}], duration, language }` |
| POST | `/api/render` | `{ images: string[], audioUrl, words?, music?, captionStyle? }` | `{ videoUrl }` |
| POST | `/api/upload-youtube` | `{ videoUrl, title, description, tags[], privacy? }` | `{ videoId, watchUrl }` |
| GET  | `/api/upload-youtube/auth/start` | — | 302 → Google consent |
| GET  | `/api/upload-youtube/auth/callback` | `?code=` | sets refresh token, 302 → frontend |

All POST bodies are validated with Zod on the backend. All errors return `{ error: string }` with a 4xx/5xx status. The frontend's `lib/api.ts` is a thin typed wrapper that throws `ApiError` with the parsed message.

## 8. Environment variables

### Frontend (Vercel project settings)

| Var | Example | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.serefkeser.com` | Public; baked into client bundle |
| `NEXT_PUBLIC_SITE_URL` | `https://serefkeser.com` | Used for canonical + OG tags |
| `CONTACT_INBOX_EMAIL` | `nalbants2001@gmail.com` | Displayed on /contact page as `mailto:` link in v1 (no SMTP) |

### Backend (Render service env)

| Var | Source | Notes |
|---|---|---|
| `PORT` | Render injects | Don't override |
| `HOST` | `0.0.0.0` | From render.yaml |
| `NODE_ENV` | `production` | From render.yaml |
| `CORS_ORIGIN` | `https://serefkeser.com,https://www.serefkeser.com` | **Not** `your-frontend.vercel.app` — fix the placeholder from the pasted file |
| `OPENAI_API_KEY` | secret | sync: false |
| `OPENAI_TEXT_MODEL` | `gpt-4o-mini` | |
| `STABILITY_API_KEY` | secret | sync: false |
| `ELEVENLABS_API_KEY` | secret | sync: false |
| `ELEVENLABS_VOICE_ID` | `EXAVITQu4vr4xnSDxMaL` | |
| `ELEVENLABS_MODEL_ID` | `eleven_multilingual_v2` | |
| `GOOGLE_CLIENT_ID` | from GCP console | OAuth |
| `GOOGLE_CLIENT_SECRET` | from GCP console | OAuth, sync: false |
| `GOOGLE_REDIRECT_URI` | `https://api.serefkeser.com/api/upload-youtube/auth/callback` | Must match GCP console exactly |
| `YOUTUBE_REFRESH_TOKEN` | obtained via OAuth flow once | Stored as Render secret after first auth |
| `YOUTUBE_UPLOAD_DEFAULT_CATEGORY` | `22` | People & Blogs |
| `YOUTUBE_UPLOAD_DEFAULT_PRIVACY` | `private` | Safe default |
| `RENDER_TMP_DIR` | `/tmp/ai-studio-tmp` | Render gives ephemeral /tmp |
| `RENDER_OUTPUT_DIR` | `/tmp/ai-studio-renders` | |

`.env.example` files in both `frontend/` and `backend/` will commit with the keys but no values.

## 9. Deployment & auto-deploy

### Backend → Render
- Render reads `backend/render.yaml` (Blueprint).
- `rootDir: backend`, `buildCommand: npm ci`, `startCommand: npm start`.
- Auto-deploy: any push to `main` that touches `backend/**` triggers a rebuild.
- Health check: `/api/health` returns 200 → green.
- Custom domain `api.serefkeser.com` configured in Render dashboard, Render gives the CNAME target.

### Frontend → Vercel
- Vercel project linked to the same GitHub repo, Root Directory = `frontend`.
- Auto-deploy: any push to `main` that touches `frontend/**` triggers a build. PRs get preview URLs.
- Custom domains: `serefkeser.com` (apex) + `www.serefkeser.com` (redirect).
- Build command: `next build`. Output: Vercel auto-detects Next.js 15.

### CI (GitHub Actions)
`.github/workflows/ci.yml`:
- On PR: `npm ci && npm run lint && npx tsc --noEmit` in `frontend/`. `npm ci && node --check src/server.js` in `backend/` (no test suite yet — added later).
- Doesn't deploy. Vercel and Render handle their own deploys; CI just gatekeeps merges.

### Promotion model
There's no staging environment in v1. PRs get Vercel preview URLs; the backend has no preview environment on Render's free/starter tier. Acceptable risk: the backend changes are small and the frontend can hit the production backend from previews (CORS allows `*.vercel.app` previews, see §10).

## 10. CORS

Backend's CORS origin allowlist:
- `https://serefkeser.com`
- `https://www.serefkeser.com`
- Any origin matching `/^https:\/\/serefkesercom(-[a-z0-9-]+)?\.vercel\.app$/` (Vercel auto-generated preview URLs for this project)
- `http://localhost:3000` (dev)

The exact preview hostname pattern is whatever Vercel assigns once the project is created; the regex is updated on first preview deploy if Vercel uses a different prefix.

The pasted `server.js` uses an exact-match list. We extend it to support a regex/glob check for the Vercel preview pattern. Without this, every PR preview hits CORS and the developer can't test against prod backend.

## 11. YouTube OAuth flow

1. User clicks "Connect YouTube" in `/app`.
2. Frontend opens `https://api.serefkeser.com/api/upload-youtube/auth/start` in a popup.
3. Backend redirects to Google's consent screen with scope `https://www.googleapis.com/auth/youtube.upload`, redirect_uri set to `https://api.serefkeser.com/api/upload-youtube/auth/callback`.
4. Google redirects back with `?code=`.
5. Backend exchanges for refresh + access tokens, stores the **refresh token** to a server-side secret (Render dashboard updates the env var via Render's API or a one-shot logged token the operator copies in).
6. Subsequent uploads use the stored refresh token to mint short-lived access tokens.

**v1 limitation:** single-account upload. The Render service is the YouTube identity. This is intentional — multi-tenant OAuth needs per-user token storage (Postgres + encryption), out of scope for the verification milestone. The OAuth flow is built so that adding multi-tenant later is a token-storage swap, not a redesign.

## 12. Bugs in the pasted code that must be fixed

The WhatsApp-pasted code arrived with multiple syntax errors (missing backticks on template literals — they look right in the source but were eaten by the chat formatter), truncated files, and a few real defects. I'm listing them so they don't get re-introduced verbatim.

### Syntax (template literals stripped of backticks)
- `server.js`: `cb(new Error(CORS blocked: ${origin}))` → must be `cb(new Error(\`CORS blocked: ${origin}\`))`. Same fix needed at every `${...}` in `server.js`, `openai.js`, `stability.js`, `elevenlabs.js`, `whisper.js`, `ass.js`, `images.js`, `audio.js`. Treat every interpolated string as needing backticks.

### Real defects
- `openai.js` `safeParseJson`: the cleaning regex is `/json/gi` and `//g` — both broken. Should be `/^```json\s*/i` and `/```$/` (strip code fences). The eaten characters are markdown fence backticks.
- `server.js` `CORS_ORIGIN` default placeholder is `https://your-frontend.vercel.app` — replace with real production origins.
- `server.js` rate limit is global at 60 req/min for all `/api/*` routes. Image generation legitimately calls Stability 3× concurrently; limit should be route-specific (heavy routes 10/min, light routes 60/min).
- `images.js` writes files to `RENDER_OUTPUT_DIR/images/` and serves them via `/static/renders/`. On Render the working dir is fine, but `/tmp` is per-instance — if the service is restarted between image generation and rendering, the files vanish. Acceptable for v1 because the whole pipeline runs in one user session within one instance lifetime, but document the limitation.
- The pasted code imports `multer` in `package.json` but no route uses it. Either wire it up to `/api/audio/transcribe` (file upload) or remove the dep. The transcribe endpoint as designed needs it.
- `whisper.js` reads the entire audio buffer into memory with `fs.readFileSync`. Fine for ≤25MB Whisper limit but should stream for safety.
- The `audio.js` body in the WhatsApp dump is actually a **duplicate of `images.js`** (paste error). The real audio router needs to wrap `generateVoice` (ElevenLabs) and optionally `transcribeWithWords` (Whisper).
- No `render.js` source was pasted — must be written from scratch. It needs to: download images + audio to tmp, run FFmpeg with the Ken-Burns / cross-fade chain, burn the .ass subtitle track, write MP4, stream a URL back.
- No `youtube.js` source was pasted — must be written from scratch using `googleapis` package + the resumable upload protocol.
- The pasted `render.yaml` doesn't include `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` env vars. Must add.

These all become P0 items in the implementation plan. None of them are speculative — they are observable in the pasted text or in the missing files.

## 13. What v1 explicitly does NOT do

- No user accounts, no auth on the app — single-tenant, single YouTube account.
- No background music ducking yet (FFmpeg supports it; out of scope for first ship).
- No payment / credits / quotas — Cloudflare/Vercel rate limits + API rate limits are the only ceiling.
- No multi-language UI (Turkish narration is hardcoded in the prompt; UI is English).
- No project history / saved projects on a server. JSON export only.
- No video editor — re-runs are fire-and-forget.
- No TikTok upload (the cards mention TikTok; their API is far more painful and out of scope for the YouTube-verification milestone).

## 14. Success criteria for "done"

1. `https://serefkeser.com` loads, shows marketing pages, scores ≥90 Lighthouse Performance + Accessibility on mobile.
2. `https://serefkeser.com/privacy` and `/terms` are reachable and link from the homepage footer.
3. `https://api.serefkeser.com/api/health` returns 200 with `{ok:true}`.
4. From `/app`, a fresh user can: enter a prompt → generate script → generate 3 images → generate voice → render MP4 → preview MP4. (YouTube upload requires the operator's OAuth setup; tested separately.)
5. `git push origin main` triggers Vercel deploy + Render deploy automatically and both succeed.
6. The repo passes `npx tsc --noEmit` (frontend) and `node --check src/server.js` (backend) in CI.
7. Google's OAuth consent screen accepts the privacy/terms URLs and verification can be requested.

## 15. Out-of-band setup the human must do

These can't be automated from this session and will be flagged in the final HANDOFF:

- Create the GitHub repo `windcrash64/serefkesercom` (empty, or let the first push initialize it via the PAT in `~/.git-credentials`).
- DNS records on the registrar that owns `serefkeser.com` (apex A → Vercel IP, www CNAME, api CNAME → Render).
- Vercel: log in with `npx vercel login`, link the repo (or do it through the dashboard).
- Render: log in, create a new Blueprint from the repo's `backend/render.yaml`.
- Google Cloud Console: create OAuth client, add redirect URI, paste secrets into Render.
- Buy and paste in the API keys: OpenAI, Stability, ElevenLabs.
- Once OAuth client is set up, run the `/auth/start` flow once to get the refresh token, paste it into Render env.

The implementation plan will cite §15 at every point where human action is required and pause cleanly.
