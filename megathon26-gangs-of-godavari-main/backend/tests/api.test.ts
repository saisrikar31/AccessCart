import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();

describe("AccessCart API", () => {
  it("GET /api/health", async () => {
    const r = await request(app).get("/api/health");
    expect(r.status).toBe(200);
    expect(r.body.status).toBe("ok");
  });
  it("GET /api/health/ready", async () => {
    const r = await request(app).get("/api/health/ready");
    expect(r.status).toBe(200);
  });
  it("GET /api/health/integrations does not leak secrets", async () => {
    const r = await request(app).get("/api/health/integrations");
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toMatch(/api_key|secret/i);
    expect(r.body.integrations.anuvaadhubModels).toMatchObject({ asr: expect.any(Array), mt: expect.any(Array), tts: expect.any(Array), ocr: expect.any(Array) });
    expect(r.body.integrations.anuvaadhubModelRequests).toMatchObject({ asr: expect.any(Object), mt: expect.any(Object), tts: expect.any(Object), ocr: expect.any(Object) });
  });
  it("GET /api/products returns paginated", async () => {
    const r = await request(app).get("/api/products");
    expect(r.status).toBe(200);
    expect(r.body.items.length).toBeGreaterThan(0);
    expect(r.body.total).toBeGreaterThan(0);
  });
  it("GET /api/products/categories", async () => {
    const r = await request(app).get("/api/products/categories");
    expect(r.body.categories).toContain("Electronics");
  });
  it("GET /api/products/search q=headphones budget implied", async () => {
    const r = await request(app).get("/api/products/search").query({ q: "headphones" });
    expect(r.body.items.length).toBeGreaterThan(0);
  });
  it("GET /api/products/search with maxPrice filter respects budget", async () => {
    const r = await request(app).get("/api/products/search").query({ maxPrice: 3000 });
    expect(r.body.items.every((p:any)=>p.price<=3000)).toBe(true);
  });
  it("GET /api/products/:id found", async () => {
    const r = await request(app).get("/api/products/p1");
    expect(r.status).toBe(200);
    expect(r.body.product.id).toBe("p1");
  });
  it("GET /api/products/:id not found", async () => {
    const r = await request(app).get("/api/products/unknown");
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe("PRODUCT_NOT_FOUND");
  });
  it("POST /api/products/compare valid", async () => {
    const r = await request(app).post("/api/products/compare").send({ productIds: ["p1","p6"] });
    expect(r.status).toBe(200);
    expect(r.body.comparison.attributes.length).toBeGreaterThan(0);
  });
  it("POST /api/products/compare invalid id", async () => {
    const r = await request(app).post("/api/products/compare").send({ productIds: ["p1","bad"] });
    expect(r.status).toBe(400);
  });
  it("POST /api/products/compare single id rejected", async () => {
    const r = await request(app).post("/api/products/compare").send({ productIds: ["p1"] });
    expect(r.status).toBe(400);
  });
  it("POST /api/assistant/chat search", async () => {
    const r = await request(app).post("/api/assistant/chat").send({ text: "headphones under 4000", language: "en" });
    expect(r.status).toBe(200);
    expect(r.body.intent).toBeDefined();
    expect(r.body.responseText).toBeDefined();
    // budget respected
    if (r.body.products.length) expect(r.body.products.every((p:any)=>p.price<=4000)).toBe(true);
  });
  it("POST /api/assistant/chat reviews missing", async () => {
    const r = await request(app).post("/api/assistant/chat").send({ text: "reviews for yoga mat", language: "en" });
    expect(r.status).toBe(200);
  });
  it("POST /api/assistant/chat budget no match asks confirmation", async () => {
    const r = await request(app).post("/api/assistant/chat").send({ text: "headphones under 100", language: "en" });
    expect(r.body.requiresConfirmation).toBe(true);
  });
  it("POST /api/translation/translate mock", async () => {
    const r = await request(app).post("/api/translation/translate").send({ text: "hello", sourceLanguage:"en", targetLanguage:"hi" });
    expect(r.status).toBe(200);
    expect(r.body.isMock).toBe(true);
  });
  it("POST /api/speech/synthesize mock", async () => {
    const r = await request(app).post("/api/speech/synthesize").send({ text: "hello world" });
    expect(r.status).toBe(200);
    expect(r.body.audioBase64).toBeDefined();
    expect(r.body.isMock).toBe(true);
  });
  it("POST /api/speech/synthesize missing text fails with 400", async () => {
    const r = await request(app).post("/api/speech/synthesize").send({});
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("INVALID_REQUEST");
  });
  it("POST /api/speech/transcribe mock", async () => {
    const r = await request(app)
      .post("/api/speech/transcribe")
      .attach("audio", Buffer.from("RIFF....WAVE"), "audio.wav");
    expect(r.status).toBe(200);
    expect(r.body.text).toBeDefined();
    expect(r.body.isMock).toBe(true);
  });
  it("POST /api/speech/transcribe missing audio fails with 400", async () => {
    const r = await request(app).post("/api/speech/transcribe");
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("INVALID_SPEECH_INPUT");
  });
  it("POST /api/ocr/extract in mock mode returns 503 MISSING_INTEGRATION_CONFIG", async () => {
    const r = await request(app)
      .post("/api/ocr/extract")
      .field("language", "en")
      .attach("image", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "test.png");
    expect(r.status).toBe(503);
    expect(r.body.error.code).toBe("MISSING_INTEGRATION_CONFIG");
  });
  it("POST /api/ocr/extract missing image fails with 400", async () => {
    const r = await request(app)
      .post("/api/ocr/extract")
      .field("language", "en");
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("INVALID_REQUEST");
  });
  it("Cart flow: add -> get -> preview -> simulate requires confirmation", async () => {
    const add = await request(app).post("/api/cart").send({ productId: "p1", quantity: 1 });
    expect(add.status).toBe(201);
    const sid = add.body.cart.sessionId;
    const get = await request(app).get(`/api/cart/${sid}`);
    expect(get.status).toBe(200);
    const preview = await request(app).post(`/api/cart/${sid}/preview`);
    expect(preview.status).toBe(200);
    expect(preview.body.preview.subtotal).toBe(3499);
    // simulate without confirm fails
    const fail = await request(app).post("/api/orders/simulate").send({ sessionId: sid });
    expect(fail.status).toBe(400);
    // with confirm succeeds
    const ok = await request(app).post("/api/orders/simulate").send({ sessionId: sid, confirm: true });
    expect(ok.status).toBe(200);
    expect(ok.body.orderId).toMatch(/^SIM-/);
    expect(ok.body.status).toBe("simulated");
  });
  it("Cart add out_of_stock rejected", async () => {
    const r = await request(app).post("/api/cart").send({ productId: "p4", quantity: 1 });
    expect(r.status).toBe(409);
  });
  it("Cart totals are server-computed (client price ignored)", async () => {
    const add = await request(app).post("/api/cart").send({ productId: "p1", quantity: 2 });
    const sid = add.body.cart.sessionId;
    const preview = await request(app).post(`/api/cart/${sid}/preview`);
    expect(preview.body.preview.subtotal).toBe(6998);
  });
});
