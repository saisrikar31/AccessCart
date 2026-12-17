import { Router } from "express";
import multer from "multer";
import { mockTranscribe, mockSynthesize, bhashiniStatus } from "../../integrations/bhashini/adapter.js";
import { env } from "../../config/env.js";
import { anuvaadHubAdapter } from "../../integrations/anuvaadhub/adapter.js";
import { AppError } from "../../utils/errors.js";

const upload = multer({ limits: { fileSize: 5 * 1024 * 1024 - 1 } });
const router = Router();

router.post("/transcribe", upload.single("audio"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: { code: "INVALID_SPEECH_INPUT", message: "Audio file required (field: audio)", requestId: (req as any).requestId, retryable: false } });
    if (!req.file.mimetype.startsWith("audio/")) {
      return res.status(400).json({ error: { code: "INVALID_SPEECH_INPUT", message: "Unsupported audio format", requestId: (req as any).requestId, retryable: false } });
    }
    if (env.ANUVAADHUB_MODE === "real") {
      const language = req.body?.language ?? req.query?.language;
      if (!(language === "en" || language === "hi" || language === "te")) {
        throw new AppError("INVALID_SPEECH_INPUT", "Choose an ASR language: en, hi, or te", 400);
      }
      if (!["audio/wav", "audio/x-wav", "audio/wave"].includes(req.file.mimetype) || !req.file.originalname.toLowerCase().endsWith(".wav")) {
        throw new AppError("INVALID_SPEECH_INPUT", "An audio/wav file with a .wav filename is required", 400);
      }
      const result = await anuvaadHubAdapter.transcribe(req.file.buffer, language, req.file.originalname);
      return res.json({ ...result, provider: "anuvaadhub", isMock: false });
    }
    const result = await mockTranscribe(req.file.buffer);
    return res.json({ ...result, provider: bhashiniStatus(), isMock: true });
  } catch (error) { next(error); }
});

router.post("/synthesize", async (req, res, next) => {
  try {
    const { text, language, gender } = req.body || {};
    if (!text || typeof text !== "string") return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "text is required", requestId: (req as any).requestId, retryable: false } });
    if (env.ANUVAADHUB_MODE === "real") {
      const targetLanguage = language || "en";
      if (!(targetLanguage === "en" || targetLanguage === "hi" || targetLanguage === "te")) {
        throw new AppError("INVALID_REQUEST", "Choose a TTS language: en, hi, or te", 400);
      }
      const selectedGender = gender || "female";
      if (!(selectedGender === "male" || selectedGender === "female")) {
        throw new AppError("INVALID_REQUEST", "gender must be 'male' or 'female'", 400);
      }
      const result = await anuvaadHubAdapter.synthesize(text, targetLanguage, selectedGender);
      return res.json({ ...result, provider: "anuvaadhub", isMock: false, text, gender: selectedGender });
    }
    const result = await mockSynthesize(text);
    return res.json({ ...result, language: language || "en", provider: bhashiniStatus(), isMock: true, text });
  } catch (error) { next(error); }
});

export default router;
