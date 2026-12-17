import { Router } from "express";
import multer from "multer";
import { env } from "../../config/env.js";
import { anuvaadHubAdapter } from "../../integrations/anuvaadhub/adapter.js";
import { missingIntegration } from "../../utils/errors.js";

const router = Router();
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 - 1 } });

router.post("/extract", upload.single("image"), async (req, res, next) => {
  try {
    const language = (req.body?.language ?? req.query?.language) as string;
    if (language !== "en" && language !== "hi" && language !== "te") {
      return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "OCR language must be one of: en, hi, te", requestId: (req as any).requestId, retryable: false } });
    }
    if (!req.file) return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "Image file required (field: image)", requestId: (req as any).requestId, retryable: false } });
    if (env.ANUVAADHUB_MODE !== "real") throw missingIntegration("OCR has no mock implementation; configure AnuvaadHub and set ANUVAADHUB_MODE=real");
    if (req.file.mimetype !== "image/jpeg" && req.file.mimetype !== "image/png" && req.file.mimetype !== "image/jpg") {
      return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "OCR accepts JPG, JPEG, or PNG images", requestId: (req as any).requestId, retryable: false } });
    }
    const mimeType = (req.file.mimetype === "image/jpg" ? "image/jpeg" : req.file.mimetype) as "image/jpeg" | "image/png";
    const result = await anuvaadHubAdapter.recognizeImage(req.file.buffer, mimeType, req.file.originalname, language as "en" | "hi" | "te");
    return res.json({ ...result, provider: "anuvaadhub", isMock: false, language });
  } catch (error) {
    return next(error);
  }
});

export default router;
