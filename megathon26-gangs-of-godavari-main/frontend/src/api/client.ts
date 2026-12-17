const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

async function req(path: string, opts: RequestInit = {}) {
  const isFormData = typeof FormData !== "undefined" && opts.body instanceof FormData;
  const headers: Record<string, string> = {};
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { ...headers, ...(opts.headers || {}) },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Request failed with status ${res.status}`;
    throw Object.assign(new Error(message), { data, status: res.status, code: data?.error?.code });
  }
  return data;
}

export type SupportedLanguage = "en" | "hi" | "te";
export type SupportedTranslationPair = "en-hi" | "hi-en" | "en-te" | "te-en";

export const api = {
  // Existing catalogue & commerce methods
  getProducts: (params: Record<string, string | number> = {}) =>
    req(`/api/products?${new URLSearchParams(params as any).toString()}`),
  search: (params: Record<string, string | number> = {}) =>
    req(`/api/products/search?${new URLSearchParams(params as any).toString()}`),
  getProduct: (id: string) => req(`/api/products/${id}`),
  categories: () => req(`/api/products/categories`),
  getFilters: () => req(`/api/products/filters`),
  compare: (ids: string[]) =>
    req(`/api/products/compare`, { method: "POST", body: JSON.stringify({ productIds: ids }) }),
  assistantChat: (body: any) =>
    req(`/api/assistant/chat`, { method: "POST", body: JSON.stringify(body) }),
  addToCart: (body: any) =>
    req(`/api/cart`, { method: "POST", body: JSON.stringify(body) }),
  getCart: (sid: string) => req(`/api/cart/${sid}`),
  updateCartItem: (sid: string, itemId: string, quantity: number) =>
    req(`/api/cart/${sid}/items/${itemId}`, { method: "PATCH", body: JSON.stringify({ quantity }) }),
  removeCartItem: (sid: string, itemId: string) =>
    req(`/api/cart/${sid}/items/${itemId}`, { method: "DELETE" }),
  cartPreview: (sid: string) =>
    req(`/api/cart/${sid}/preview`, { method: "POST" }),
  simulateOrder: (body: any) =>
    req(`/api/orders/simulate`, { method: "POST", body: JSON.stringify(body) }),
  health: () => req(`/api/health`),
  healthIntegrations: () => req(`/api/health/integrations`),

  // AnuvaadHub Multilingual Integrations
  translate: (body: { text: string; sourceLanguage: SupportedLanguage; targetLanguage: SupportedLanguage }) =>
    req(`/api/translation/translate`, { method: "POST", body: JSON.stringify(body) }),

  synthesize: (body: { text: string; language: SupportedLanguage; gender?: "female" | "male" }) =>
    req(`/api/speech/synthesize`, { method: "POST", body: JSON.stringify({ gender: "female", ...body }) }),

  transcribe: (audio: Blob | File, language: SupportedLanguage, filename = "speech.wav") => {
    const fd = new FormData();
    const finalName = filename.toLowerCase().endsWith(".wav") ? filename : `${filename}.wav`;
    fd.append("audio", audio, finalName);
    fd.append("language", language);
    return req(`/api/speech/transcribe`, { method: "POST", body: fd });
  },

  ocrExtract: (image: Blob | File, language: SupportedLanguage, filename = "image.png") => {
    const fd = new FormData();
    fd.append("image", image, filename);
    fd.append("language", language);
    return req(`/api/ocr/extract`, { method: "POST", body: fd });
  },
};
