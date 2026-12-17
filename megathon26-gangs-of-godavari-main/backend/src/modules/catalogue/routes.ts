import { Router } from "express";
import { ProductQuerySchema } from "../../schemas/product.js";
import { getAllProducts, getById, getCategories, getBrands, searchProducts } from "../../repositories/productRepo.js";

const router = Router();

router.get("/categories", (_req, res) => {
  res.json({ categories: getCategories(), brands: getBrands() });
});

router.get("/filters", (_req, res) => {
  res.json({
    categories: getCategories(),
    brands: getBrands(),
    priceRange: { min: 0, max: 50000, currency: "INR" },
    availability: ["in_stock", "out_of_stock", "unknown"],
    sortOptions: ["price_asc", "price_desc", "name", "rating"],
  });
});

router.get("/search", (req, res, next) => {
  const parsed = ProductQuerySchema.safeParse(req.query);
  if (!parsed.success) return next(parsed.error);
  const q = parsed.data;
  const filtered = searchProducts(q);
  const total = filtered.length;
  const start = (q.page - 1) * q.pageSize;
  const items = filtered.slice(start, start + q.pageSize);
  res.json({ items, total, page: q.page, pageSize: q.pageSize, totalPages: Math.ceil(total / q.pageSize) });
});

router.get("/", (req, res, next) => {
  const parsed = ProductQuerySchema.safeParse(req.query);
  if (!parsed.success) return next(parsed.error);
  const q = parsed.data;
  const filtered = searchProducts(q);
  const total = filtered.length;
  const start = (q.page - 1) * q.pageSize;
  const items = filtered.slice(start, start + q.pageSize);
  res.json({ items, total, page: q.page, pageSize: q.pageSize, totalPages: Math.ceil(total / q.pageSize) });
});

router.get("/:id", (req, res) => {
  const p = getById(req.params.id);
  if (!p) return res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND", message: `Product ${req.params.id} not found`, requestId: (req as any).requestId, retryable: false } });
  res.json({ product: p });
});

export default router;
