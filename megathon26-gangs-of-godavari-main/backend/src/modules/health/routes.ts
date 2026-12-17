import { Router } from "express";
import { env } from "../../config/env.js";
import { loadAnuvaadHubConfig } from "../../integrations/anuvaadhub/config.js";
import { getAnuvaadHubModelRequestStates } from "../../integrations/anuvaadhub/model-status.js";
import { bhashiniStatus } from "../../integrations/bhashini/adapter.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ status: "ok", version: "1.0.0", uptime: process.uptime() });
});

router.get("/ready", (_req, res) => {
  // No DB required for prototype; report ready
  res.json({ status: "ready", database: env.DATABASE_URL ? "configured" : "not_configured_using_sample_data" });
});

router.get("/integrations", (_req, res) => {
  const anuvaadHub = loadAnuvaadHubConfig();
  const anuvaadHubConfiguration = anuvaadHub.status;
  const integrations = {
    database: env.DATABASE_URL ? "configured" : "not_configured",
    bhashini: bhashiniStatus(),
    anuvaadhub: env.ANUVAADHUB_MODE === "mock" ? "mock" : anuvaadHubConfiguration,
    anuvaadhubMode: env.ANUVAADHUB_MODE,
    anuvaadhubConfiguration: anuvaadHubConfiguration,
    anuvaadhubModels: anuvaadHub.configured,
    anuvaadhubModelRequests: getAnuvaadHubModelRequestStates(anuvaadHub.configured),
    llm: env.LLM_API_KEY ? "configured" : (env.LLM_PROVIDER === "mock" ? "mock" : "not_configured"),
  };
  // Never expose secret values
  res.json({ integrations, mockMode: env.LLM_PROVIDER === "mock" });
});

export default router;
