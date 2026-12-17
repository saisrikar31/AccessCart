import dotenv from "dotenv";
dotenv.config();

export type Env = {
  NODE_ENV: string;
  PORT: number;
  FRONTEND_ORIGIN: string;
  DATABASE_URL: string | null;
  BHASHINI_BASE_URL: string | null;
  BHASHINI_API_KEY: string | null;
  BHASHINI_USER_ID: string | null;
  BHASHINI_INFERENCE_ENDPOINT: string | null;
  ANUVAADHUB_BASE_URL: string | null;
  ANUVAADHUB_API_KEY: string | null;
  ANUVAADHUB_MODE: "mock" | "real";
  LLM_PROVIDER: string;
  LLM_API_KEY: string | null;
  LLM_MODEL: string | null;
};

function str(name: string, fallback: string | null = null): string | null {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v;
}

export function loadEnv(): Env {
  return {
    NODE_ENV: str("NODE_ENV", "development")!,
    PORT: parseInt(str("PORT", "4000")!, 10) || 4000,
    FRONTEND_ORIGIN: str("FRONTEND_ORIGIN", "http://localhost:5173")!,
    DATABASE_URL: str("DATABASE_URL"),
    BHASHINI_BASE_URL: str("BHASHINI_BASE_URL"),
    BHASHINI_API_KEY: str("BHASHINI_API_KEY"),
    BHASHINI_USER_ID: str("BHASHINI_USER_ID"),
    BHASHINI_INFERENCE_ENDPOINT: str("BHASHINI_INFERENCE_ENDPOINT"),
    ANUVAADHUB_BASE_URL: str("ANUVAADHUB_BASE_URL"),
    ANUVAADHUB_API_KEY: str("ANUVAADHUB_API_KEY"),
    ANUVAADHUB_MODE: str("ANUVAADHUB_MODE", "mock") === "real" ? "real" : "mock",
    LLM_PROVIDER: str("LLM_PROVIDER", "mock")!,
    LLM_API_KEY: str("LLM_API_KEY"),
    LLM_MODEL: str("LLM_MODEL"),
  };
}

export const env: Env = loadEnv();

export function validateEnvOrThrow(e: Env): void {
  // No required secrets - all integrations degrade to mock
  // Just validate PORT etc
  if (!e.PORT || isNaN(e.PORT)) throw new Error("Invalid PORT");
}
