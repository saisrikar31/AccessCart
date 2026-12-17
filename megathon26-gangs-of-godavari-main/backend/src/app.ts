import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { requestId } from "./middleware/request-id.js";
import { errorHandler } from "./middleware/error-handler.js";

import healthRoutes from "./modules/health/routes.js";
import catalogueRoutes from "./modules/catalogue/routes.js";
import comparisonRoutes from "./modules/comparison/routes.js";
import assistantRoutes from "./modules/assistant/routes.js";
import speechRoutes from "./modules/speech/routes.js";
import translationRoutes from "./modules/translation/routes.js";
import ocrRoutes from "./modules/ocr/routes.js";
import cartRoutes from "./modules/cart/routes.js";
import ordersRoutes from "./modules/orders/routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(requestId);

  // Rate limiting for expensive endpoints
  const limiter = rateLimit({ windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false });
  app.use("/api/assistant", limiter);
  app.use("/api/speech", limiter);
  app.use("/api/translation", limiter);
  app.use("/api/ocr", limiter);

  app.use("/api/health", healthRoutes);
  app.use("/api/products", catalogueRoutes);
  app.use("/api/products/compare", comparisonRoutes);
  app.use("/api/assistant", assistantRoutes);
  app.use("/api/speech", speechRoutes);
  app.use("/api/translation", translationRoutes);
  app.use("/api/ocr", ocrRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/orders", ordersRoutes);

  // OpenAPI placeholder
  app.get("/api/openapi.json", (_req, res) => {
    res.json({
      openapi: "3.0.0",
      info: { title: "AccessCart API", version: "1.0.0" },
      paths: {
        "/api/health": { get: { summary: "Health" } },
        "/api/products": { get: { summary: "List products" } },
        "/api/products/{id}": { get: { summary: "Get product" } },
        "/api/products/search": { get: { summary: "Search" } },
        "/api/products/compare": { post: { summary: "Compare" } },
        "/api/assistant/chat": { post: { summary: "Assistant chat" } },
        "/api/speech/transcribe": { post: { summary: "Transcribe" } },
        "/api/speech/synthesize": { post: { summary: "Synthesize" } },
        "/api/translation/translate": { post: { summary: "Translate" } },
        "/api/ocr/extract": { post: { summary: "Extract text from image" } },
        "/api/cart": { post: { summary: "Add to cart" } },
        "/api/orders/simulate": { post: { summary: "Simulate order" } },
      },
    });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: { code: "INVALID_REQUEST", message: "Route not found", requestId: (res.req as any).requestId, retryable: false } });
  });

  app.use(errorHandler);
  return app;
}
