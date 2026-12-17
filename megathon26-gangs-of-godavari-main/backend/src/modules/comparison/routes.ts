import { Router } from "express";
import { CompareSchema } from "../../schemas/product.js";
import { getById } from "../../repositories/productRepo.js";

const router = Router();

router.post("/", (req, res, next) => {
  const parsed = CompareSchema.safeParse(req.body);
  if (!parsed.success) return next(parsed.error);

  const products = parsed.data.productIds.map(id => getById(id));
  const missing = parsed.data.productIds.filter((_, i) => !products[i]);
  if (missing.length) {
    return res.status(400).json({ error: { code: "INVALID_REQUEST", message: `Invalid product IDs: ${missing.join(", ")}`, requestId: (req as any).requestId, retryable: false } });
  }
  const valid = products as NonNullable<typeof products[number]>[];

  // Collect all spec keys
  const allKeys = [...new Set(valid.flatMap(p => Object.keys(p.specifications || {})))];
  const rows = allKeys.map(key => ({
    attribute: key,
    values: valid.map(p => (p.specifications as any)[key] ?? null),
    allEqual: new Set(valid.map(p => (p.specifications as any)[key] ?? "__missing__")).size === 1,
  }));

  const priceRow = { attribute: "price", values: valid.map(p => `${p.price} ${p.currency}`), allEqual: new Set(valid.map(p=>p.price)).size===1 };
  const availabilityRow = { attribute: "availability", values: valid.map(p=>p.availability), allEqual: new Set(valid.map(p=>p.availability)).size===1 };

  res.json({
    products: valid.map(p => ({ id: p.id, name: p.name, brand: p.brand, category: p.category, price: p.price, currency: p.currency, availability: p.availability, rating: p.rating })),
    comparison: {
      attributes: [...rows, priceRow, availabilityRow].map(r => ({
        attribute: r.attribute,
        values: r.values.map((v,i) => ({ productId: valid[i].id, value: v, missing: v===null })),
        allEqual: r.allEqual,
      })),
    },
    note: "Comparison grounded in catalogue data. Missing attributes marked as unavailable.",
  });
});

export default router;
