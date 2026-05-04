# serefkeser.com

AI-powered short-form video automation. Public site + working app at https://serefkeser.com.

## Layout

- `frontend/` — Vite + React 18 SPA. Marketing pages (`/`, `/privacy`, `/terms`, `/contact`) plus the AI Studio at `/app`. Deploys to Vercel.
- `backend/` — Express server. Owns OpenAI / Stability / ElevenLabs / Whisper / FFmpeg / YouTube upload. Deploys to Render via `backend/render.yaml`.
- `docs/` — design spec, implementation plan, API contract, deployment guide.

## Architecture

```
serefkeser.com (Vercel)              api.serefkeser.com (Render)
  ├─ /                                  ├─ /api/health
  ├─ /privacy                           ├─ /api/script  /improve  /ideas
  ├─ /terms                             ├─ /api/images  /regenerate
  ├─ /contact                           ├─ /api/audio
  └─ /app    ───── HTTPS calls ────►    ├─ /api/render
                                        └─ /api/upload-youtube
```

YouTube OAuth happens client-side via Firebase Authentication (Google provider, `youtube.upload` scope). The frontend sends the access token as `Authorization: Bearer <token>` on the upload request; the backend never stores it.

## Run locally

Two terminals:

**Backend:**
```bash
cd backend
npm install
cp .env.example .env
# fill in OPENAI_API_KEY, STABILITY_API_KEY, ELEVENLABS_API_KEY at minimum
npm run dev
# → http://localhost:8787/api/health
```

**Frontend:**
```bash
cd frontend
npm install
cp .env.example .env
# fill in VITE_FIREBASE_* if you want the YouTube upload step (optional for dev)
npm run dev
# → http://localhost:5173
```

Vite proxies `/api/*` and `/static/*` to `http://localhost:8787` when `VITE_API_BASE_URL` is empty.

## Deploy

`git push origin main` triggers both:
- Vercel rebuilds `frontend/` (root directory configured in Vercel dashboard).
- Render rebuilds `backend/` (Blueprint reads `backend/render.yaml`).

See `docs/deployment.md` for the one-time setup steps.

## Status

See `HANDOFF.md`.
