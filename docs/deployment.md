# Deployment Guide

One-time setup to take this repo from `git push` to a working `serefkeser.com`.

## 0. Prerequisites

- Domain `serefkeser.com` registered, you control DNS.
- API keys: OpenAI, Stability AI, ElevenLabs.
- Firebase project (for YouTube OAuth).
- GitHub repo `windcrash64/serefkesercom`.

## 1. Push the repo

```bash
cd D:/serefkesercom
git remote add origin https://github.com/windcrash64/serefkesercom.git
git push -u origin main
```

## 2. Backend on Render

1. Sign in at <https://render.com> with GitHub.
2. **New → Blueprint** → connect `windcrash64/serefkesercom`. Render reads `backend/render.yaml`.
3. After the first deploy, set the secret env vars in the Render dashboard (these have `sync: false` in the blueprint):
   - `OPENAI_API_KEY`
   - `STABILITY_API_KEY`
   - `ELEVENLABS_API_KEY`
4. Trigger a redeploy after pasting secrets. Health check `/api/health` should turn green.
5. **Settings → Custom Domains** → add `api.serefkeser.com`. Render gives you a CNAME target.

## 3. DNS at the registrar

Add three records on `serefkeser.com`:

| Type | Name | Value |
|---|---|---|
| A | `@` | `76.76.21.21` (Vercel) |
| CNAME | `www` | `cname.vercel-dns.com` |
| CNAME | `api` | (the value Render shows in step 2.5) |

Wait 5–60 min for propagation.

## 4. Frontend on Vercel

1. Sign in at <https://vercel.com> with GitHub.
2. **Add New → Project** → import `windcrash64/serefkesercom`.
3. **Root Directory** = `frontend`. Framework auto-detects as Vite.
4. **Environment Variables** (Production + Preview + Development):
   - `VITE_API_BASE_URL` = `https://api.serefkeser.com`
   - `VITE_SITE_URL` = `https://serefkeser.com`
   - `VITE_CONTACT_EMAIL` = `nalbants2001@gmail.com`
   - `VITE_FIREBASE_API_KEY` = (from Firebase console)
   - `VITE_FIREBASE_AUTH_DOMAIN` = `<project>.firebaseapp.com`
   - `VITE_FIREBASE_PROJECT_ID` = `<project>`
   - `VITE_FIREBASE_STORAGE_BUCKET` = `<project>.appspot.com`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` = (from Firebase console)
   - `VITE_FIREBASE_APP_ID` = (from Firebase console)
5. **Deploy**.
6. **Settings → Domains** → add `serefkeser.com` and `www.serefkeser.com`.

## 5. Firebase + Google OAuth

1. <https://console.firebase.google.com> → create or pick a project.
2. **Authentication → Sign-in method** → enable **Anonymous** and **Google**.
3. **Authentication → Settings → Authorized domains** → add `serefkeser.com` and any preview domains you'll use (`*.vercel.app` is allowed by default).
4. **Project settings → Your apps → Web** → register an app, copy the config into the Vercel env vars from step 4.4.
5. Google Cloud Console (the project Firebase is linked to) → **APIs & Services → Library** → enable **YouTube Data API v3**.
6. **APIs & Services → OAuth consent screen** → set:
   - App name: `serefkeser.com`
   - User support email + developer contact: `nalbants2001@gmail.com`
   - App domain: `serefkeser.com`
   - Privacy policy: `https://serefkeser.com/privacy`
   - Terms of service: `https://serefkeser.com/terms`
   - Authorized domains: `serefkeser.com`, `firebaseapp.com`
   - Scopes: add `.../auth/youtube.upload`
7. Submit for verification when ready (takes a few weeks; until then the consent screen says "unverified" but works for the developer's account).

## 6. Verification

```bash
curl https://api.serefkeser.com/api/health      # → {"ok":true,...}
open https://serefkeser.com                     # → marketing homepage
open https://serefkeser.com/privacy             # → privacy page
open https://serefkeser.com/app                 # → AI Studio
```

In Studio, end-to-end requires real API keys + Firebase + a connected Google account.

## 7. Rotating secrets

- Render: **Settings → Environment** → edit and save. Render restarts the service.
- Vercel: **Settings → Environment Variables** → edit. Trigger a redeploy.
- Never commit `.env` files. The repo's `.gitignore` already blocks them.

## 8. Future: removing Render dependency

If Render becomes a problem (cold starts, pricing), rebuild the backend on Railway or Fly.io. Only the `api.serefkeser.com` CNAME has to change. The frontend is unaffected because it only talks to `api.serefkeser.com`, not `*.onrender.com`.
