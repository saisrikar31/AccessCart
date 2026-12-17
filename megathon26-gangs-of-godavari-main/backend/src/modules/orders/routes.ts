import { Router } from "express";
import { z } from "zod";
import { cartPreview, clearCart } from "../cart/store.js";
import { v4 as uuid } from "uuid";

const router = Router();

const SimulateSchema = z.object({
  sessionId: z.string(),
  confirm: z.literal(true, { errorMap: () => ({ message: "Explicit confirmation required: set confirm to true" }) }),
});

router.post("/simulate", (req, res) => {
  const parsed = SimulateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: { code: "INVALID_CONFIRMATION", message: "Explicit confirmation required (confirm: true)", requestId: (req as any).requestId, retryable: false, details: parsed.error.flatten() } });
  }
  try {
    const preview = cartPreview(parsed.data.sessionId);
    if (preview.lines.length===0) return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "Cart is empty", requestId: (req as any).requestId, retryable: false } });
    if (preview.warnings.length) return res.status(409).json({ error: { code: "OUT_OF_STOCK", message: preview.warnings.join("; "), requestId: (req as any).requestId, retryable: false } });
    const orderId = `SIM-${uuid().slice(0,8).toUpperCase()}`;
    clearCart(parsed.data.sessionId);
    res.json({
      orderId,
      status: "simulated",
      message: "This is a simulated order. No payment was processed and no real purchase was made.",
      preview,
    });
  } catch (e:any) {
    res.status(e.statusCode||500).json({ error: { code: e.code||"INTERNAL_ERROR", message: e.message, requestId: (req as any).requestId, retryable: false } });
  }
});

export default router;
