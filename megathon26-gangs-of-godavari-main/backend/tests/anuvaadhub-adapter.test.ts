import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAnuvaadHubAdapter } from "../src/integrations/anuvaadhub/adapter.js";
import { loadAnuvaadHubConfig } from "../src/integrations/anuvaadhub/config.js";
import { getAnuvaadHubModelRequestStates, recordAnuvaadHubRequest } from "../src/integrations/anuvaadhub/model-status.js";

let temporaryDirectory: string | undefined;

afterEach(() => {
  vi.unstubAllGlobals();
  if (temporaryDirectory) rmSync(temporaryDirectory, { recursive: true, force: true });
  temporaryDirectory = undefined;
});

function adapterWithMockFetch(fetcher: typeof fetch) {
  temporaryDirectory = mkdtempSync(join(tmpdir(), "accesscart-anuvaadhub-adapter-"));
  const path = join(temporaryDirectory, "config.json");
  const endpoint = (name: string) => ({ url: `https://${name}.provider.invalid/model`, token: `test-${name}-token` });
  const config = {
    asr: { en: endpoint("asr-en"), hi: endpoint("asr-hi"), te: endpoint("asr-te") },
    mt: { "en-hi": endpoint("mt-en-hi"), "hi-en": endpoint("mt-hi-en"), "en-te": endpoint("mt-en-te"), "te-en": endpoint("mt-te-en") },
    tts: { en: endpoint("tts-en"), hi: endpoint("tts-hi"), te: endpoint("tts-te") },
    ocr: { en: endpoint("ocr-en"), hi: endpoint("ocr-hi"), te: endpoint("ocr-te") },
  };
  writeFileSync(path, JSON.stringify(config), "utf8");
  return createAnuvaadHubAdapter(loadAnuvaadHubConfig(path), fetcher);
}

function success(data: Record<string, unknown>) {
  return new Response(JSON.stringify({ status: "success", message: "ok", data, error: null, code: 200 }), { status: 200 });
}

function wavFile(seconds = 1): Buffer {
  const sampleRate = 8_000;
  const dataSize = sampleRate * seconds * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + dataSize, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write("data", 36); wav.writeUInt32LE(dataSize, 40);
  return wav;
}

describe("AnuvaadHub model request status", () => {
  it("reports not attempted, succeeded, and failed states without provider details", () => {
    const model = `status-probe-${Date.now()}`;
    const configured = { asr: [], mt: [model], tts: [], ocr: [] };
    expect(getAnuvaadHubModelRequestStates(configured).mt[model]).toBe("not_attempted");
    recordAnuvaadHubRequest("mt", model, "succeeded");
    expect(getAnuvaadHubModelRequestStates(configured).mt[model]).toBe("succeeded");
    recordAnuvaadHubRequest("mt", model, "failed");
    expect(getAnuvaadHubModelRequestStates(configured).mt[model]).toBe("failed");
  });
});

describe("AnuvaadHub documented requests", () => {
  it("selects each configured MT pair and sends the documented JSON request", async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => success({ output_text: "translated" }));
    const api = adapterWithMockFetch(fetcher);
    const pairs = [["en", "hi"], ["hi", "en"], ["en", "te"], ["te", "en"]] as const;
    for (const [source, target] of pairs) {
      await expect(api.translate("Hello there", source, target)).resolves.toMatchObject({ translatedText: "translated", sourceLanguage: source, targetLanguage: target });
    }
    expect(fetcher).toHaveBeenCalledTimes(pairs.length);
    for (const [index, [source, target]] of pairs.entries()) {
      const [url, init] = fetcher.mock.calls[index];
      expect(url).toBe(`https://mt-${source}-${target}.provider.invalid/model`);
      expect(init?.method).toBe("POST");
      expect(new Headers(init?.headers).get("access-token")).toBe(`test-mt-${source}-${target}-token`);
      expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
      expect(JSON.parse(String(init?.body))).toEqual({ input_text: "Hello there" });
    }
    const requestStates = getAnuvaadHubModelRequestStates({ asr: [], mt: pairs.map(([source, target]) => `${source}-${target}`), tts: [], ocr: [] });
    expect(Object.values(requestStates.mt).every((state) => state === "succeeded")).toBe(true);
  });

  it("rejects unsupported translation pairs and more than 50 words", async () => {
    const api = adapterWithMockFetch(vi.fn<typeof fetch>());
    await expect(api.translate("hello", "hi", "te")).rejects.toMatchObject({ statusCode: 400 });
    await expect(api.translate(Array.from({ length: 51 }, () => "word").join(" "), "en", "hi")).rejects.toMatchObject({ statusCode: 400 });
  });

  it("refuses missing model configuration before making a provider request", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const config = loadAnuvaadHubConfig(join(tmpdir(), `accesscart-missing-models-${process.pid}-${Date.now()}.json`));
    const api = createAnuvaadHubAdapter(config, fetcher);
    await expect(api.translate("Hello", "en", "hi")).rejects.toMatchObject({
      statusCode: 503,
      code: "MISSING_INTEGRATION_CONFIG",
      details: { category: "configuration_error" },
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("selects each ASR model and sends WAV in the documented audio_file field", async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => success({ recognized_text: "recognized" }));
    const api = adapterWithMockFetch(fetcher);
    for (const language of ["en", "hi", "te"] as const) {
      await expect(api.transcribe(wavFile(), language, "sample.wav")).resolves.toMatchObject({ text: "recognized", language });
    }
    expect(fetcher).toHaveBeenCalledTimes(3);
    for (const [index, language] of (["en", "hi", "te"] as const).entries()) {
      const [url, init] = fetcher.mock.calls[index];
      expect(url).toBe(`https://asr-${language}.provider.invalid/model`);
      expect(init?.method).toBe("POST");
      expect(new Headers(init?.headers).get("access-token")).toBe(`test-asr-${language}-token`);
      const form = await new Request("https://provider.invalid", init).formData();
      expect(form.get("audio_file")).toBeInstanceOf(File);
      expect((form.get("audio_file") as File).type).toBe("audio/wav");
    }
  });

  it("rejects ASR files that exceed the documented duration", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const api = adapterWithMockFetch(fetcher);
    await expect(api.transcribe(wavFile(21), "en", "long.wav")).rejects.toMatchObject({ statusCode: 400 });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("selects each TTS model, sends text and gender, and downloads the returned WAV", async () => {
    const generatedWav = wavFile();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (_input, init) => {
      if (init?.method === "GET") return new Response(generatedWav, { status: 200, headers: { "content-type": "binary/octet-stream" } });
      return success({ s3_url: "https://tto-asset.s3.ap-south-1.amazonaws.com/tts_output/result.wav" });
    });
    const api = adapterWithMockFetch(fetcher);
    for (const [index, language] of (["en", "hi", "te"] as const).entries()) {
      const gender = index % 2 === 0 ? "female" : "male";
      const text = ["Hello world", "नमस्ते", "నమస్కారం"][index];
      const result = await api.synthesize(text, language, gender);
      expect(result.contentType).toBe("audio/wav");
      expect(Buffer.from(result.audioBase64, "base64").equals(generatedWav)).toBe(true);
      const [url, init] = fetcher.mock.calls[index * 2];
      expect(url).toBe(`https://tts-${language}.provider.invalid/model`);
      expect(init?.method).toBe("POST");
      expect(new Headers(init?.headers).get("access-token")).toBe(`test-tts-${language}-token`);
      expect(JSON.parse(String(init?.body))).toEqual({ text, gender });
      expect(fetcher.mock.calls[index * 2 + 1][1]).toMatchObject({ method: "GET", redirect: "manual" });
    }
  });

  it("rejects TTS special characters and untrusted audio URLs", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(success({ s3_url: "https://attacker.invalid/audio.wav" }));
    const api = adapterWithMockFetch(fetcher);
    await expect(api.synthesize("Hello!", "en", "male")).rejects.toMatchObject({ statusCode: 400 });
    await expect(api.synthesize("Hello", "en", "male")).rejects.toMatchObject({ statusCode: 502 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("reports sanitized TTS audio format diagnostics", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(success({ s3_url: "https://tto-asset.s3.ap-south-1.amazonaws.com/tts_output/result.wav" }))
      .mockResolvedValueOnce(new Response(Buffer.from("not-wav"), { status: 200, headers: { "content-type": "audio/mpeg" } }));
    const api = adapterWithMockFetch(fetcher);
    await expect(api.synthesize("Hello", "en", "female")).rejects.toMatchObject({
      statusCode: 502,
      code: "EXTERNAL_PROVIDER_ERROR",
      details: {
        category: "invalid_audio_response",
        wavFileExtension: true,
        supportedContentType: false,
        wavSignatureValid: false,
        contentType: "audio/mpeg",
        audioBytes: 7,
      },
    });
  });

  it("selects each language-specific OCR model and sends file multipart", async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => success({ decoded_text: "AccessCart" }));
    const api = adapterWithMockFetch(fetcher);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
    for (const language of ["en", "hi", "te"] as const) {
      await expect(api.recognizeImage(png, "image/png", "label.png", language)).resolves.toEqual({ extractedText: "AccessCart" });
    }
    expect(fetcher).toHaveBeenCalledTimes(3);
    for (const [index, language] of (["en", "hi", "te"] as const).entries()) {
      const [url, init] = fetcher.mock.calls[index];
      expect(url).toBe(`https://ocr-${language}.provider.invalid/model`);
      expect(init?.method).toBe("POST");
      expect(new Headers(init?.headers).get("access-token")).toBe(`test-ocr-${language}-token`);
      const form = await new Request("https://provider.invalid", init).formData();
      expect(form.get("file")).toBeInstanceOf(File);
      expect((form.get("file") as File).type).toBe("image/png");
    }
  });

  it("reports a missing language-specific OCR model without making a provider request", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const missingConfigPath = join(tmpdir(), `accesscart-missing-ocr-${process.pid}-${Date.now()}.json`);
    const api = createAnuvaadHubAdapter(loadAnuvaadHubConfig(missingConfigPath), fetcher);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
    await expect(api.recognizeImage(png, "image/png", "label.png", "te")).rejects.toMatchObject({
      statusCode: 503,
      code: "MISSING_INTEGRATION_CONFIG",
      details: { category: "configuration_error" },
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("classifies upstream status, invalid JSON, and unexpected response formats safely", async () => {
    for (const [response, expected] of [
      [new Response(null, { status: 401 }), { statusCode: 502, code: "ANUVAADHUB_UPSTREAM_ERROR", details: { category: "upstream_http_error", upstreamStatus: 401 } }],
      [new Response(null, { status: 429 }), { statusCode: 429, code: "RATE_LIMIT_EXCEEDED", details: { category: "upstream_http_error", upstreamStatus: 429 } }],
      [new Response("not-json", { status: 200 }), { statusCode: 502, code: "ANUVAADHUB_INVALID_JSON", details: { category: "invalid_json", upstreamStatus: 200 } }],
      [new Response(JSON.stringify({ status: "success", data: {} }), { status: 200 }), { statusCode: 502, code: "ANUVAADHUB_INVALID_RESPONSE", details: { category: "unexpected_response_format", upstreamStatus: 200 } }],
    ] as const) {
      const api = adapterWithMockFetch(vi.fn<typeof fetch>().mockResolvedValue(response));
      await expect(api.translate("Hello", "en", "hi")).rejects.toMatchObject(expected);
    }
  });

  it("classifies network failures without returning their potentially sensitive message", async () => {
    const api = adapterWithMockFetch(vi.fn<typeof fetch>().mockRejectedValue(new Error("secret-bearing network detail")));
    await expect(api.translate("Hello", "en", "hi")).rejects.toMatchObject({
      statusCode: 502,
      code: "ANUVAADHUB_NETWORK_ERROR",
      message: "Could not reach AnuvaadHub",
      details: { category: "network_failure" },
    });
    expect(getAnuvaadHubModelRequestStates({ asr: [], mt: ["en-hi"], tts: [], ocr: [] }).mt["en-hi"]).toBe("failed");
  });

  it("preserves timeout classification", async () => {
    const timeout = new Error("timeout"); timeout.name = "TimeoutError";
    const api = adapterWithMockFetch(vi.fn<typeof fetch>().mockRejectedValue(timeout));
    await expect(api.translate("Hello", "en", "hi")).rejects.toMatchObject({ statusCode: 504, code: "REQUEST_TIMEOUT" });
  });
});
