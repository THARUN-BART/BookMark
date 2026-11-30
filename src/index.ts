import express, { type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { connectDB } from "./config/db";
import { redis } from "./config/redis";
import { rateLimiter } from "./middlewares/rateLimiter";
import authRouter from "./module/auth/auth.routes";
import bookmarkRouter from "./module/bookmark/bookmark.routes";
import folderRouter from "./module/folder/folder.routes";
import tagRouter from "./module/tag/tag.routes";
import { bookmarkService } from "./module/bookmark/bookmark.service";

const app = express();
const port = process.env.PORT || 3000;

// 🛡️ Security & Observability Middlewares
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// 🛡️ General API Rate Limiter: Max 100 requests per minute across all /api routes
app.use("/api", rateLimiter(100, 60));

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    status: "UP",
    service: "bookmark-api",
    date: new Date().toISOString(),
  });
});

// Auth endpoints
app.use("/api/auth", authRouter);

// Bookmark endpoints (Protected by authenticate)
app.use("/api/bookmarks", bookmarkRouter);

// Folder endpoints (Protected by authenticate)
app.use("/api/folders", folderRouter);

// Tag endpoints (Protected by authenticate)
app.use("/api/tags", tagRouter);

async function startServer() {
  // 1. Verify database connection first
  await connectDB();

  // 2. Verify Redis connection
  await redis.ping();

  // 3. Schedule 30-day trash cleanup (runs on startup + every 24 hours)
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  bookmarkService.cleanExpiredTrash();
  setInterval(() => {
    bookmarkService.cleanExpiredTrash();
  }, ONE_DAY_MS);

  // 4. Start the HTTP server
  app.listen(port, () => {
    console.log(`🚀 Server listening on http://localhost:${port}`);
  });
}

startServer();
