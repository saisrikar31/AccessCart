import { Product } from "../schemas/product.js";
import { readFileSync } from "fs";
import { join } from "path";

const raw = readFileSync(join(process.cwd(), "data", "sample-products.json"), "utf-8");
const products: Product[] = JSON.parse(raw) as Product[];

export function getAllProducts(): Product[] {
  return products;
}
export function getById(id: string): Product | undefined {
  return products.find(p => p.id === id);
}
export function getCategories(): string[] {
  return [...new Set(products.map(p => p.category))];
}
export function getBrands(): string[] {
  return [...new Set(products.map(p => p.brand).filter(Boolean) as string[])];
}

export function searchProducts(opts: {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: string;
  sortBy?: string;
}): Product[] {
  let result = [...products];
  if (opts.q) {
    const q = opts.q.toLowerCase();
    result = result.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q)
    );
  }
  if (opts.category) result = result.filter(p => p.category.toLowerCase() === opts.category!.toLowerCase());
  if (opts.brand) result = result.filter(p => p.brand?.toLowerCase() === opts.brand!.toLowerCase());
  if (opts.minPrice !== undefined) result = result.filter(p => p.price >= opts.minPrice!);
  if (opts.maxPrice !== undefined) result = result.filter(p => p.price <= opts.maxPrice!);
  if (opts.availability) result = result.filter(p => p.availability === opts.availability);

  if (opts.sortBy === "price_asc") result.sort((a,b)=>a.price-b.price);
  else if (opts.sortBy === "price_desc") result.sort((a,b)=>b.price-a.price);
  else if (opts.sortBy === "name") result.sort((a,b)=>a.name.localeCompare(b.name));
  else if (opts.sortBy === "rating") result.sort((a,b)=>(b.rating??0)-(a.rating??0));

  return result;
}
