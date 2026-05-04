# API Contract

Base: `https://api.serefkeser.com` (prod) or `http://localhost:8787` (dev).

All POST bodies are JSON. All errors are `{ error: string }` with 4xx/5xx status.

## Health

`GET /api/health` → `{ ok: true, env, time }`

## Script

`POST /api/script`
```json
{ "prompt": "string", "platform": "tiktok|youtube|instagram|twitter", "duration": 30 }
```
→ `{ script: "Turkish narration", imagePrompts: ["en1","en2","en3"] }`

`POST /api/script/improve` `{ prompt }` → `{ prompt }`
`POST /api/script/ideas` `{}` → `{ ideas: string[] }` (15 Turkish ideas)

## Images

`POST /api/images` `{ prompts: string[], style?: string }`
→ `{ images: [{ index, ok, image: "data:image/png;base64,...", fileUrl: "/static/renders/images/<id>.png", error }] }`

`POST /api/images/regenerate` `{ prompt, style? }`
→ `{ image, fileUrl }`

## Audio

`GET /api/audio/voices` → `{ voices: [{ id, name }] }`

`POST /api/audio` `{ text, voice? }`
→ `{ id, fileUrl: "/static/renders/audio/<id>.mp3", mp3Base64, mimeType: "audio/mpeg" }`

## Render

`POST /api/render`
```json
{
  "images": ["data:image/png;base64,..." or raw b64, ...],
  "audioMp3Base64": "..." | "audioFileUrl": "/static/renders/audio/<id>.mp3",
  "minDuration": 30,
  "subtitles": true,
  "language": "tr"
}
```
→ `{ id, url: "/static/renders/<id>.mp4", durationSec, hasSubtitles }`

Whisper failure does not fail the render — subtitles are optional.

## YouTube upload

`POST /api/upload-youtube`
- Headers: `Authorization: Bearer <google-access-token-with-youtube.upload-scope>`
- multipart body: `title` (required), `description?`, `tags?` (csv), `categoryId?`, `privacyStatus?` (`private|unlisted|public`), and EITHER `video` (file) OR `videoUrl` (path returned by `/api/render`).

→ `{ id, url, status }`

The access token is obtained client-side via Firebase Google sign-in with the `youtube.upload` scope; the backend never stores it.

## Static files

`GET /static/renders/<path>` — generated images, audio, and videos. Cache: 1 hour.

## Rate limits

`/api/*` is globally limited to 120 req/min per IP.
