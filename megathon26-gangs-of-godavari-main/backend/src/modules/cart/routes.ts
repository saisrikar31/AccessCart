import { Router } from "express";
import { CartAddSchema, CartUpdateSchema } from "../../schemas/product.js";
import { addItem, getCart, updateItem, removeItem, cartPreview } from "./store.js";

const router = Router();

router.post("/", (req, res, next) => {
  try {
    const parsed = CartAddSchema.safeParse(req.body);
    if (!parsed.success) return next(parsed.error);
    const cart = addItem(parsed.data.sessionId, parsed.data.productId, parsed.data.variantId, parsed.data.quantity);
    res.status(201).json({ cart });
  } catch (e:any) {
    const code = e.code || "INTERNAL_ERROR";
    const status = e.statusCode || 500;
    res.status(status).json({ error: { code, message: e.message, requestId: (req as any).requestId, retryable: false } });
  }
});

router.get("/:sessionId", (req, res) => {
  const cart = getCart(req.params.sessionId);
  if (!cart) return res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND", message: "Cart not found", requestId: (req as any).requestId, retryable: false } });
  res.json({ cart });
});

router.patch("/:sessionId/items/:itemId", (req, res) => {
  const parsed = CartUpdateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "INVALID_REQUEST", message: "Invalid quantity", requestId: (req as any).requestId, retryable: false } });
  try {
    const cart = updateItem(req.params.sessionId, req.params.itemId, parsed.data.quantity);
    res.json({ cart });
  } catch (e:any) {
    res.status(e.statusCode||500).json({ error: { code: e.code||"INTERNAL_ERROR", message: e.message, requestId: (req as any).requestId, retryable: false } });
  }
});

router.delete("/:sessionId/items/:itemId", (req, res) => {
  try {
    const cart = removeItem(req.params.sessionId, req.params.itemId);
    res.json({ cart });
  } catch (e:any) {
    res.status(e.statusCode||500).json({ error: { code: e.code||"INTERNAL_ERROR", message: e.message, requestId: (req as any).requestId, retryable: false } });
  }
});

router.post("/:sessionId/preview", (req, res) => {
  try {
    const preview = cartPreview(req.params.sessionId);
    res.json({ preview });
  } catch (e:any) {
    res.status(e.statusCode||500).json({ error: { code: e.code||"INTERNAL_ERROR", message: e.message, requestId: (req as any).requestId, retryable: false } });
  }
});

export default router;
