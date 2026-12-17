import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadAnuvaadHubConfig } from "../src/integrations/anuvaadhub/config.js";
import { bhashiniStatus } from "../src/integrations/bhashini/adapter.js";

let temporaryDirectory: string | undefined;

afterEach(() => {
  if (temporaryDirectory) rmSync(temporaryDirectory, { recursive: true, force: true });
  temporaryDirectory = undefined;
});

function temporaryConfig(contents: string): string {
  temporaryDirectory = mkdtempSync(join(tmpdir(), "accesscart-anuvaadhub-"));
  const path = join(temporaryDirectory, "config.json");
  writeFileSync(path, contents, "utf8");
  return path;
}

describe("AnuvaadHub configuration scaffolding", () => {
  it("treats a missing config file as unconfigured", () => {
    expect(loadAnuvaadHubConfig(join(tmpdir(), "accesscart-missing-config.json")).status).toBe("not_configured");
  });

  it("treats placeholder and incomplete endpoint credentials as unconfigured", () => {
    const result = loadAnuvaadHubConfig(temporaryConfig(JSON.stringify({
      mt: {
        "en-hi": { url: "https://provider.invalid/model", token: "PASTE_TOKEN_HERE" },
        "en-te": { url: "https://provider.invalid/model" },
        "hi-en": { token: "test-token" },
      },
    })));
    expect(result.status).toBe("not_configured");
    expect(result.configured).toEqual({ asr: [], mt: [], tts: [], ocr: [] });
  });

  it("handles malformed JSON without leaking its contents", () => {
    expect(loadAnuvaadHubConfig(temporaryConfig("not-json-secret-looking-value")).status).toBe("invalid_config");
  });

  it("keeps absent language models unconfigured without disabling other task slots", () => {
    const result = loadAnuvaadHubConfig(temporaryConfig(JSON.stringify({
      asr: { en: { url: "https://asr.invalid/en", token: "test-access-token" }, hi: { url: "https://asr.invalid/hi" } },
      mt: {}, tts: {}, ocr: {},
    })));
    expect(result.status).toBe("configured_unverified");
    expect(result.configured.asr).toEqual(["en"]);
  });

  it("rejects a malformed top-level configuration", () => {
    expect(loadAnuvaadHubConfig(temporaryConfig(JSON.stringify({ asr: "invalid" }))).status).toBe("invalid_config");
  });

  it("reports validated endpoint entries as configured but unverified", () => {
    const endpoint = { url: "https://provider.invalid/model", token: "test-token-value" };
    const config = {
      asr: { en: endpoint, hi: endpoint, te: endpoint },
      mt: { "en-hi": endpoint, "hi-en": endpoint, "en-te": endpoint, "te-en": endpoint },
      tts: { en: endpoint, hi: endpoint, te: endpoint },
      ocr: { en: endpoint, hi: endpoint, te: endpoint },
    };
    const result = loadAnuvaadHubConfig(temporaryConfig(JSON.stringify(config)));
    expect(result.status).toBe("configured_unverified");
    expect(result.configured.asr).toEqual(["en", "hi", "te"]);
    expect(result.configured.ocr).toEqual(["en", "hi", "te"]);
  });
});

describe("Bhashini mock status", () => {
  it("always reports mock while adapter operations remain mock-only", () => {
    expect(bhashiniStatus()).toBe("mock");
  });
});
