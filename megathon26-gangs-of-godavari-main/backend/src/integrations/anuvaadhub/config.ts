import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

const endpointSchema = z.unknown();
const configSchema = z.object({
  asr: z.object({ en: endpointSchema, hi: endpointSchema, te: endpointSchema }).partial().default({}),
  mt: z.object({ "en-hi": endpointSchema, "hi-en": endpointSchema, "en-te": endpointSchema, "te-en": endpointSchema }).partial().default({}),
  tts: z.object({ en: endpointSchema, hi: endpointSchema, te: endpointSchema }).partial().default({}),
  ocr: z.object({ en: endpointSchema, hi: endpointSchema, te: endpointSchema, default: endpointSchema }).partial().default({}),
});

export type AnuvaadHubConfig = {
  asr: Partial<Record<"en" | "hi" | "te", { url?: string; token?: string }>>;
  mt: Partial<Record<"en-hi" | "hi-en" | "en-te" | "te-en", { url?: string; token?: string }>>;
  tts: Partial<Record<"en" | "hi" | "te", { url?: string; token?: string }>>;
  ocr: Partial<Record<"en" | "hi" | "te" | "default", { url?: string; token?: string }>>;
};
export type AnuvaadHubTask = keyof AnuvaadHubConfig;
export type AnuvaadHubStatus = "not_configured" | "configured_unverified" | "invalid_config";

export type AnuvaadHubConfigResult = {
  status: AnuvaadHubStatus;
  config: AnuvaadHubConfig | null;
  configured: Record<AnuvaadHubTask, string[]>;
};

const emptyConfigured = (): Record<AnuvaadHubTask, string[]> => ({ asr: [], mt: [], tts: [], ocr: [] });

function isPlaceholder(value: string): boolean {
  return /paste|placeholder|your[_\s-]*(?:access[_\s-]*)?(?:token|url|endpoint|key)|example|todo|changeme/i.test(value.trim());
}

function isRealHttpUrl(value: string): boolean {
  if (isPlaceholder(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

function candidates(): string[] {
  return [
    ...(process.env.ANUVAADHUB_CONFIG_PATH ? [resolve(process.env.ANUVAADHUB_CONFIG_PATH)] : []),
    resolve(__dirname, "../../../config/anuvaadhub.json"),
    resolve(process.cwd(), "backend/config/anuvaadhub.json"),
    resolve(process.cwd(), "config/anuvaadhub.json"),
  ];
}

export function anuvaadHubConfigPath(): string | null {
  return candidates().find(existsSync) ?? null;
}

export function loadAnuvaadHubConfig(filePath = anuvaadHubConfigPath()): AnuvaadHubConfigResult {
  if (!filePath || !existsSync(filePath)) {
    return { status: "not_configured", config: null, configured: emptyConfigured() };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    return { status: "invalid_config", config: null, configured: emptyConfigured() };
  }

  const parsed = configSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "invalid_config", config: null, configured: emptyConfigured() };
  }

  const config = parsed.data as unknown as AnuvaadHubConfig;
  const configured = emptyConfigured();
  let invalidUrl = false;

  for (const task of Object.keys(config) as AnuvaadHubTask[]) {
    for (const [key, endpoint] of Object.entries(config[task])) {
      if (endpoint === undefined) continue;
      if (!endpoint || typeof endpoint !== "object" || !("url" in endpoint) || !("token" in endpoint)) {
        continue;
      }
      const entry = endpoint as { url?: unknown; token?: unknown };
      if ((entry.url !== undefined && typeof entry.url !== "string") || (entry.token !== undefined && typeof entry.token !== "string")) {
        invalidUrl = true;
        continue;
      }
      const url = typeof entry.url === "string" ? entry.url.trim() : "";
      const token = typeof entry.token === "string" ? entry.token.trim() : "";
      const hasAnyValue = Boolean(url || token);
      const urlValid = isRealHttpUrl(url);
      if (hasAnyValue && !isPlaceholder(url) && !urlValid) invalidUrl = true;
      if (urlValid && token && !isPlaceholder(token)) configured[task].push(key);
    }
  }

  const anyConfigured = Object.values(configured).some((items) => items.length > 0);
  return {
    status: invalidUrl ? "invalid_config" : anyConfigured ? "configured_unverified" : "not_configured",
    config,
    configured,
  };
}
