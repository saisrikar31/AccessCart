import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors.js";
import { ZodError } from "zod";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = (req as any).requestId || "unknown";

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: "INVALID_REQUEST",
        message: "Validation failed",
        requestId,
        retryable: false,
        details: err.flatten(),
      },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        requestId,
        retryable: err.retryable,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  // Multer / file size etc
  if ((err as any)?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: { code: "INVALID_REQUEST", message: "File too large", requestId, retryable: false },
    });
  }

  console.error(`[${requestId}] Unhandled error:`, err);
  const isProd = process.env.NODE_ENV === "production";
  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: isProd ? "Internal server error" : (err as Error).message,
      requestId,
      retryable: false,
    },
  });
}
