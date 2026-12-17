import { z } from "zod";

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  brand: z.string().optional(),
  description: z.string(),
  price: z.number().nonnegative(),
  currency: z.string().default("INR"),
  images: z.array(z.object({ url: z.string(), alt: z.string() })),
  specifications: z.record(z.string()).default({}),
  variants: z.array(z.object({ id: z.string(), label: z.string(), price: z.number().optional() })).default([]),
  availability: z.enum(["in_stock", "out_of_stock", "unknown"]).default("unknown"),
  stockStatus: z.string().optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().nonnegative().optional(),
  reviews: z.array(z.object({ id: z.string(), rating: z.number(), text: z.string(), author: z.string().optional() })).optional(),
  source: z.string().optional(),
  isSampleData: z.boolean().default(true),
});
export type Product = z.infer<typeof ProductSchema>;

export const ProductQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  availability: z.enum(["in_stock", "out_of_stock", "unknown"]).optional(),
  sortBy: z.enum(["price_asc", "price_desc", "name", "rating"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export const CompareSchema = z.object({
  productIds: z.array(z.string()).min(2).max(6),
});

export const AssistantChatSchema = z.object({
  text: z.string().min(1).max(2000),
  language: z.enum(["en", "hi", "te"]).default("en"),
  accessibilityPreferences: z.object({
    visual: z.boolean().optional(),
    hearing: z.boolean().optional(),
    handMotor: z.boolean().optional(),
    ageingFriendly: z.boolean().optional(),
    textSize: z.enum(["normal", "large", "xlarge"]).optional(),
    simpleExplanations: z.boolean().optional(),
  }).optional(),
  conversationId: z.string().optional(),
  explicitComparison: z.boolean().optional(),
});

export const TranslateSchema = z.object({
  text: z.string().min(1).max(5000),
  sourceLanguage: z.enum(["en", "hi", "te"]),
  targetLanguage: z.enum(["en", "hi", "te"]),
});

export const CartAddSchema = z.object({
  sessionId: z.string().optional(),
  productId: z.string(),
  variantId: z.string().optional(),
  quantity: z.number().int().min(1).max(20).default(1),
});
export const CartUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(20),
});
