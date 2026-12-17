import { Router } from "express";
import { AssistantChatSchema } from "../../schemas/product.js";
import { handleAssistantChat } from "./service.js";

const router = Router();

router.post("/chat", (req, res, next) => {
  const parsed = AssistantChatSchema.safeParse(req.body);
  if (!parsed.success) return next(parsed.error);
  const result = handleAssistantChat({
    text: parsed.data.text,
    language: parsed.data.language,
    explicitComparison: parsed.data.explicitComparison,
    accessibilityPreferences: parsed.data.accessibilityPreferences,
  });
  res.json(result);
});

export default router;
