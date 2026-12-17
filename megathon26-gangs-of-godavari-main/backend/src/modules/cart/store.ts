import { v4 as uuid } from "uuid";
import { getById } from "../../repositories/productRepo.js";

export type CartItem = { itemId: string; productId: string; variantId?: string; quantity: number; priceAtAdd: number };
export type Cart = { sessionId: string; items: CartItem[]; updatedAt: string };

const carts = new Map<string, Cart>();

export function getOrCreateCart(sessionId?: string): Cart {
  if (sessionId && carts.has(sessionId)) return carts.get(sessionId)!;
  const id = sessionId || uuid();
  if (!carts.has(id)) carts.set(id, { sessionId: id, items: [], updatedAt: new Date().toISOString() });
  return carts.get(id)!;
}
export function getCart(sessionId: string): Cart | undefined {
  return carts.get(sessionId);
}
export function addItem(sessionId: string | undefined, productId: string, variantId: string | undefined, quantity: number): Cart {
  const product = getById(productId);
  if (!product) throw Object.assign(new Error(`Product ${productId} not found`), { statusCode: 404, code: "PRODUCT_NOT_FOUND" });
  if (product.availability === "out_of_stock") throw Object.assign(new Error(`Product ${product.name} is out of stock`), { statusCode: 409, code: "OUT_OF_STOCK" });
  if (variantId && !product.variants.find(v=>v.id===variantId)) throw Object.assign(new Error(`Invalid variant ${variantId}`), { statusCode: 400, code: "INVALID_REQUEST" });
  const cart = getOrCreateCart(sessionId);
  const existing = cart.items.find(i=>i.productId===productId && i.variantId===variantId);
  if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
  else cart.items.push({ itemId: uuid(), productId, variantId, quantity, priceAtAdd: product.price });
  cart.updatedAt = new Date().toISOString();
  return cart;
}
export function updateItem(sessionId: string, itemId: string, quantity: number): Cart {
  const cart = carts.get(sessionId);
  if (!cart) throw Object.assign(new Error("Cart not found"), { statusCode: 404, code: "PRODUCT_NOT_FOUND" });
  const item = cart.items.find(i=>i.itemId===itemId);
  if (!item) throw Object.assign(new Error("Item not found"), { statusCode: 404, code: "PRODUCT_NOT_FOUND" });
  item.quantity = quantity;
  cart.updatedAt = new Date().toISOString();
  return cart;
}
export function removeItem(sessionId: string, itemId: string): Cart {
  const cart = carts.get(sessionId);
  if (!cart) throw Object.assign(new Error("Cart not found"), { statusCode: 404, code: "PRODUCT_NOT_FOUND" });
  cart.items = cart.items.filter(i=>i.itemId!==itemId);
  cart.updatedAt = new Date().toISOString();
  return cart;
}

export function cartPreview(sessionId: string) {
  const cart = carts.get(sessionId);
  if (!cart) throw Object.assign(new Error("Cart not found"), { statusCode: 404, code: "PRODUCT_NOT_FOUND" });
  const lines = cart.items.map(item => {
    const product = getById(item.productId);
    const unitPrice = product ? product.price : item.priceAtAdd;
    return { ...item, name: product?.name ?? "Unknown", unitPrice, lineTotal: unitPrice * item.quantity, availability: product?.availability ?? "unknown", currency: product?.currency ?? "INR" };
  });
  const subtotal = lines.reduce((s,l)=>s+l.lineTotal,0);
  return { sessionId, lines, subtotal, currency: "INR", warnings: lines.filter(l=>l.availability==="out_of_stock").map(l=>`${l.name} is out of stock`) };
}

export function clearCart(sessionId: string) {
  carts.delete(sessionId);
}
