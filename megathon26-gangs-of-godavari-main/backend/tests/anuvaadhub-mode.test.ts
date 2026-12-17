import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/integrations/anuvaadhub/config.js", () => ({
  loadAnuvaadHubConfig: () => ({
    status: "not_configured",
    config: null,
    configured: { asr: [], mt: [], tts: [], ocr: [] },
  }),
}));

const originalMode = process.env.ANUVAADHUB_MODE;

afterEach(() => {
  if (originalMode === undefined) delete process.env.ANUVAADHUB_MODE;
  else process.env.ANUVAADHUB_MODE = originalMode;
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("AnuvaadHub provider mode", () => {
  it("real mode does not fall back to mock when the selected model is unconfigured", async () => {
    process.env.ANUVAADHUB_MODE = "real";
    vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Network calls are disabled in this test"); }));
    vi.resetModules();
    const { createApp } = await import("../src/app.js");
    const response = await request(createApp())
      .post("/api/translation/translate")
      .send({ text: "Hello", sourceLanguage: "en", targetLanguage: "hi" });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("MISSING_INTEGRATION_CONFIG");
    expect(response.body.isMock).toBeUndefined();
  });

  it("real mode reports 503 for unconfigured TTS without network calls", async () => {
    process.env.ANUVAADHUB_MODE = "real";
    vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Network calls are disabled in this test"); }));
    vi.resetModules();
    const { createApp } = await import("../src/app.js");
    const response = await request(createApp())
      .post("/api/speech/synthesize")
      .send({ text: "Hello", language: "en", gender: "female" });

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe("MISSING_INTEGRATION_CONFIG");
  });

  it("real mode validates OCR language and reports 503 for unconfigured OCR", async () => {
    process.env.ANUVAADHUB_MODE = "real";
    vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Network calls are disabled in this test"); }));
    vi.resetModules();
    const { createApp } = await import("../src/app.js");
    const app = createApp();

    const badLang = await request(app)
      .post("/api/ocr/extract")
      .field("language", "fr")
      .attach("image", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "test.png");
    expect(badLang.status).toBe(400);

    const badMime = await request(app)
      .post("/api/ocr/extract")
      .field("language", "en")
      .attach("image", Buffer.from("plain text"), "test.txt");
    expect(badMime.status).toBe(400);

    const unconf = await request(app)
      .post("/api/ocr/extract")
      .field("language", "en")
      .attach("image", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "test.png");
    expect(unconf.status).toBe(503);
    expect(unconf.body.error.code).toBe("MISSING_INTEGRATION_CONFIG");
  });
});
