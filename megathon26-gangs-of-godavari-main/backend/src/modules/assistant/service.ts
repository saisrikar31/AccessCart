import { searchProducts, getById } from "../../repositories/productRepo.js";
import { formatForAccessibility } from "../accessibility/formatter.js";

export type AssistantIntent =
  | "search" | "filter" | "product_details" | "reviews" | "compare" | "simplify"
  | "speak" | "alternatives" | "cart_action" | "clarification" | "general";

function detectIntent(text: string, explicitComparison: boolean): AssistantIntent {
  const t = text.toLowerCase();
  if (explicitComparison || /\bcompare\b/.test(t)) return "compare";
  if (/\breview/.test(t)) return "reviews";
  if (/\b(cart|add to cart|checkout|buy)\b/.test(t)) return "cart_action";
  if (/\b(speak|say|voice|read aloud)\b/.test(t)) return "speak";
  if (/\bsimpl(er|ify)|explain simply\b/.test(t)) return "simplify";
  if (/\b(alternative|other option|instead)\b/.test(t)) return "alternatives";
  if (/\b(detail|specification|tell me about)\b/.test(t)) return "product_details";
  if (/\b(filter|under|below|budget|less than|cheaper)\b/.test(t)) return "filter";
  if (t.trim().length < 6) return "clarification";
  return "search";
}

function extractBudget(text: string): number | null {
  const m = text.match(/(?:under|below|less than|budget|up to|max)\s*₹?\s*(\d[\d,]*)/i) || text.match(/₹\s*(\d[\d,]*)/);
  if (m) return parseInt(m[1].replace(/,/g,""),10);
  return null;
}

export function handleAssistantChat(opts: {
  text: string;
  language: string;
  explicitComparison?: boolean;
  accessibilityPreferences?: any;
}): any {
  const text = opts.text;
  const intent = detectIntent(text, !!opts.explicitComparison);
  const budget = extractBudget(text);
  const all = searchProducts({});

  // Try to extract a keyword for search (simple)
  const keywords = text.toLowerCase().replace(/[^a-z0-9\s]/g," ").split(/\s+/).filter(w=>w.length>2 && !["under","with","budget","show","find","search","headphones","please"].includes(w));

  let referencedIds: string[] = [];
  let products: any[] = [];
  let responseText = "";
  let comparisonRequested = intent === "compare";

  if (intent === "compare") {
    // Expect product names/ids in text; fallback to first 2 matching
    let filtered = searchProducts({ q: text });
    if (budget) filtered = filtered.filter(p=>p.price<=budget);
    products = filtered.slice(0,2);
    referencedIds = products.map(p=>p.id);
    if (products.length < 2) {
      responseText = "To compare, please specify at least two product names or IDs. For example: 'Compare p1 and p6'.";
    } else {
      responseText = `Found ${products.length} products for comparison. Use the compare action to see a grounded comparison.`;
    }
  } else if (intent === "reviews") {
    let filtered = searchProducts({ q: text });
    products = filtered.slice(0,1);
    if (products[0]) {
      referencedIds = [products[0].id];
      const p = products[0];
      if (!p.reviews || p.reviews.length===0) {
        responseText = `No review information is available for ${p.name}.`;
      } else {
        const pos = p.reviews.filter((r:any)=>r.rating>=4).map((r:any)=>r.text);
        const neg = p.reviews.filter((r:any)=>r.rating<4).map((r:any)=>r.text);
        responseText = `Reviews for ${p.name} (${p.reviewCount} reviews): Positive: ${pos.join("; ") || "none noted"}. Negative: ${neg.join("; ") || "none noted"}.`;
      }
    } else {
      responseText = "No matching product found to show reviews.";
    }
  } else if (intent === "clarification") {
    responseText = "Could you please clarify what you are looking for? For example: 'headphones under 4000' or 'show me running shoes'.";
  } else {
    // search/filter/general
    let filtered = searchProducts({ q: text });
    if (budget !== null) filtered = filtered.filter(p=>p.price<=budget);
    // Also try keyword fallback if no results
    if (filtered.length===0 && keywords.length) {
      for (const kw of keywords) {
        const r = searchProducts({ q: kw });
        if (r.length) { filtered = budget ? r.filter(p=>p.price<=budget) : r; break; }
      }
    }
    products = filtered.slice(0,6);
    referencedIds = products.map(p=>p.id);
    if (products.length===0) {
      responseText = budget
        ? `No exact matches found within your budget of ₹${budget}. Alternative products may be available if you allow a higher budget — would you like me to search with a relaxed budget?`
        : `No exact matches found for "${text}". Try different keywords or browse categories.`;
    } else {
      responseText = `Found ${filtered.length} product(s)${budget?` within ₹${budget}`:""}. Showing ${products.length}.`;
    }
  }

  // Budget permission: never auto-relax
  const requiresBudgetConfirmation = budget !== null && products.length===0;

  let finalText = formatForAccessibility(responseText, opts.accessibilityPreferences);

  return {
    responseText: finalText,
    responseLanguage: opts.language,
    intent,
    referencedProductIds: referencedIds,
    products,
    comparisonRequested,
    requiresConfirmation: requiresBudgetConfirmation || intent==="cart_action",
    confirmationMessage: requiresBudgetConfirmation ? "May I increase the budget to find alternatives?" : (intent==="cart_action" ? "Please confirm the cart action." : undefined),
  };
}
