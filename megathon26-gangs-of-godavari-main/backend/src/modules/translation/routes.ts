import { Router } from "express";
import { TranslateSchema } from "../../schemas/product.js";
import { mockTranslate, bhashiniStatus } from "../../integrations/bhashini/adapter.js";
import { env } from "../../config/env.js";
import { anuvaadHubAdapter } from "../../integrations/anuvaadhub/adapter.js";

const router = Router();

router.post("/translate", async (req, res, next) => {
  const parsed = TranslateSchema.safeParse(req.body);
  if (!parsed.success) return next(parsed.error);
  const { text, sourceLanguage, targetLanguage } = parsed.data;
  if (env.ANUVAADHUB_MODE === "real") {
    try {
      const result = await anuvaadHubAdapter.translate(text, sourceLanguage, targetLanguage);
      return res.json({ ...result, provider: "anuvaadhub", isMock: false });
    } catch (error) {
      return next(error);
    }
  }
  const translated = await mockTranslate(text, sourceLanguage, targetLanguage);
  const status = bhashiniStatus();
  res.json({ translatedText: translated, sourceLanguage, targetLanguage, provider: status, isMock: status==="mock" });
});

export default router;
