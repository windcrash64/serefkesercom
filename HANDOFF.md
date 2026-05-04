# HANDOFF

**Project:** serefkeser.com
**Date:** 2026-05-04
**Author of this handoff:** Claude (autonomous session)
**Operator:** Nalba

## What's done

- Spec written: `docs/superpowers/specs/2026-05-04-serefkesercom-design.md`
- Plan written: `docs/superpowers/plans/2026-05-04-serefkesercom.md`
- Backend (`backend/`) — full code, syntax-checked, ready to `npm install && npm start`. Routes: `/api/health`, `/api/script(/improve|/ideas)`, `/api/images(/regenerate)`, `/api/audio(/voices)`, `/api/render`, `/api/upload-youtube`. Services: openai, stability, elevenlabs, whisper, ass, ffmpeg.
- Frontend (`frontend/`) — Vite + React 18 + react-router-dom + Firebase. Marketing pages (`/`, `/privacy`, `/terms`, `/contact`) plus the AI Studio at `/app` (the polished `App.jsx` from the project author).
- Repo plumbing: root `.gitignore`, `README.md`, `HANDOFF.md`, `docs/api-contract.md`, `docs/deployment.md`.
- CORS allows `serefkeser.com`, `www.serefkeser.com`, and any `*.vercel.app` preview URL.
- `render.yaml` ready for Render Blueprint deploy.
- `vercel.json` ready (SPA rewrites + asset caching).

## What's pending — operator must do

These need a human (account access, API keys, DNS).

1. **Create the GitHub repo** `windcrash64/serefkesercom` (public or private). Empty repo is fine.
2. **First push** from `D:/serefkesercom`:
   ```bash
   git remote add origin https://github.com/windcrash64/serefkesercom.git
   git push -u origin main
   ```
3. **DNS records** on the registrar that owns `serefkeser.com` — see `docs/deployment.md` step 3.
4. **Render** Blueprint deploy + paste `OPENAI_API_KEY`, `STABILITY_API_KEY`, `ELEVENLABS_API_KEY` as Render secrets — see `docs/deployment.md` step 2.
5. **Vercel** project import + env vars — see `docs/deployment.md` step 4.
6. **Firebase** project + Google OAuth consent screen with privacy/terms links — see `docs/deployment.md` step 5.

After all six are done, `git push origin main` is the deploy command for both apps.

## Known limitations / future work

- No persistent user accounts. Single user session per browser tab. JSON export of work-in-progress is the recovery story.
- No background music yet. The FFmpeg pipeline supports it, but the UI doesn't expose it.
- No TikTok upload. YouTube only.
- Frontend `/app` retains the original "Library" tab as a "coming soon" placeholder.
- Rate limit is global at 120 req/min per IP. If a single user runs into it, split into per-route limits.

## Files NOT in the repo

- `AI-Studio-Setup.ps1.txt` and `App.jsx.txt` at the repo root — these are the source dumps from the project author. Listed in `.gitignore` (NOT committed). Keep locally for reference.
- `Yapıştırılan metin(12).txt` — also gitignored.

## Local smoke test

```bash
# terminal A
cd D:/serefkesercom/backend
npm install
cp .env.example .env   # fill in API keys
npm run dev

# terminal B
cd D:/serefkesercom/frontend
npm install
cp .env.example .env   # fill VITE_FIREBASE_* if you want YouTube
npm run dev

# browser
http://localhost:5173/      # marketing home
http://localhost:5173/app   # studio
http://localhost:8787/api/health
```
