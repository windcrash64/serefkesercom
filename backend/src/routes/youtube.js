import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { google } from "googleapis";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";

const router = Router();
const upload = multer({
  storage: multer.diskStorage({
    destination: path.resolve(process.env.RENDER_TMP_DIR || "./tmp"),
    filename: (_req, file, cb) => cb(null, `yt_${Date.now()}_${file.originalname}`)
  }),
  limits: { fileSize: 256 * 1024 * 1024 }
});

router.post("/", upload.single("video"), asyncHandler(async (req, res) => {
  const auth = req.headers.authorization || req.headers["x-youtube-access-token"];
  const accessToken = (auth || "").replace(/^Bearer\s+/i, "").trim();
  if (!accessToken) throw new HttpError(401, "Missing YouTube access token");

  const { title, description = "", tags = "", privacyStatus, categoryId, videoUrl } = req.body;
  if (!title) throw new HttpError(400, "title required");

  let filePath = req.file?.path;

  if (!filePath && videoUrl) {
    const renderDir = path.resolve(process.env.RENDER_OUTPUT_DIR || "./renders");
    const safe = path.basename(videoUrl);
    const candidate = path.join(renderDir, safe);
    if (!fs.existsSync(candidate)) throw new HttpError(404, "video file not found");
    filePath = candidate;
  }

  if (!filePath) throw new HttpError(400, "video file required");

  const oauth2 = new google.auth.OAuth2();
  oauth2.setCredentials({ access_token: accessToken });
  const youtube = google.youtube({ version: "v3", auth: oauth2 });

  try {
    const result = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title: String(title).slice(0, 100),
          description: String(description).slice(0, 5000),
          tags: typeof tags === "string" ? tags.split(",").map(t => t.trim()).filter(Boolean) : tags,
          categoryId: String(categoryId || process.env.YOUTUBE_UPLOAD_DEFAULT_CATEGORY || "22")
        },
        status: {
          privacyStatus: privacyStatus || process.env.YOUTUBE_UPLOAD_DEFAULT_PRIVACY || "private",
          selfDeclaredMadeForKids: false
        }
      },
      media: { body: fs.createReadStream(filePath) }
    });

    res.json({
      id: result.data.id,
      url: `https://www.youtube.com/watch?v=${result.data.id}`,
      status: result.data.status
    });
  } catch (err) {
    const code = err.code || err.response?.status || 500;
    const msg = err.errors?.[0]?.message || err.message || "YouTube upload failed";
    throw new HttpError(code >= 400 && code < 600 ? code : 500, msg);
  } finally {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
  }
}));

export default router;
