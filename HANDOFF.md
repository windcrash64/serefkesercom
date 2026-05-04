# HANDOFF

**Project:** serefkeser.com
**Repo:** https://github.com/windcrash64/serefkesercom
**Updated:** 2026-05-04

## Status

Source pushed to `main`. Local smoke test passes (`/api/health` returns 200, `vite build` succeeds).

Pending: Vercel project setup, Render service setup, DNS records, Firebase project + Google OAuth consent screen, real API keys. All steps documented in [`docs/deployment.md`](docs/deployment.md).

## What's in the repo

- `backend/` — Express, ESM. Routes `/api/health`, `/api/script(/improve|/ideas)`, `/api/images(/regenerate)`, `/api/audio(/voices)`, `/api/render`, `/api/upload-youtube`. Services: openai, stability, elevenlabs, whisper, ass, ffmpeg.
- `frontend/` — Vite + React 18 + react-router-dom + Firebase. Marketing routes (`/`, `/privacy`, `/terms`, `/contact`) plus AI Studio at `/app`.
- `backend/render.yaml` — Render Blueprint.
- `frontend/vercel.json` — SPA rewrites + asset caching.
- `.github/workflows/ci.yml` — backend syntax check + frontend production build on every PR / push to main.
- `docs/api-contract.md`, `docs/deployment.md` — operator docs.
- `docs/superpowers/specs/`, `docs/superpowers/plans/` — design spec and implementation plan from the planning session.

## Open items

- Vercel + Render projects need to be created and linked to this repo.
- DNS records for `serefkeser.com`, `www.serefkeser.com`, `api.serefkeser.com` need to be added at the registrar.
- Firebase config (`VITE_FIREBASE_*`) and the three backend API keys need to be pasted into Vercel and Render respectively.
- The Vercel preview URL pattern in `backend/src/server.js` (`PREVIEW_REGEX`) currently matches every `*.vercel.app`. Tighten to the real Vercel-assigned preview prefix once known.

## Known limitations

- Single-user app. No accounts, no project history; reload loses in-progress work.
- No background music in the FFmpeg pipeline.
- YouTube only — no TikTok / Instagram upload.
- Rate limit is global at 120 req/min per IP. Acceptable for a single-user surface; revisit if it ever serves multiple users at once.
