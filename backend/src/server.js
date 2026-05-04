import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";

import scriptRouter from "./routes/script.js";
import imagesRouter from "./routes/images.js";
import audioRouter from "./routes/audio.js";
import renderRouter from "./routes/render.js";
import youtubeRouter from "./routes/youtube.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 8787;
const HOST = process.env.HOST || "0.0.0.0";
const NODE_ENV = process.env.NODE_ENV || "development";

const RENDER_OUTPUT_DIR = path.resolve(process.env.RENDER_OUTPUT_DIR || "./renders");
const RENDER_TMP_DIR = path.resolve(process.env.RENDER_TMP_DIR || "./tmp");
fs.mkdirSync(RENDER_OUTPUT_DIR, { recursive: true });
fs.mkdirSync(RENDER_TMP_DIR, { recursive: true });

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

const PREVIEW_REGEX = /^https:\/\/[a-z0-9-]+(-[a-z0-9-]+)?\.vercel\.app$/i;

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.length === 0) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    if (PREVIEW_REGEX.test(origin)) return cb(null, true);
    cb(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true
}));

app.use(morgan(NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, max: 120, standardHeaders: true, legacyHeaders: false }));
app.use("/static/renders", express.static(RENDER_OUTPUT_DIR, { maxAge: "1h" }));

app.get("/", (_req, res) => res.json({ service: "serefkesercom-backend", status: "ok" }));
app.get("/api/health", (_req, res) => res.json({ ok: true, env: NODE_ENV, time: new Date().toISOString() }));

app.use("/api/script", scriptRouter);
app.use("/api/images", imagesRouter);
app.use("/api/audio", audioRouter);
app.use("/api/render", renderRouter);
app.use("/api/upload-youtube", youtubeRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);

app.listen(PORT, HOST, () => {
  console.log(`[server] listening on ${HOST}:${PORT} (${NODE_ENV})`);
});
