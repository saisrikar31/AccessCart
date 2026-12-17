import type { AnuvaadHubTask } from "./config.js";

export type AnuvaadHubRequestState = "not_attempted" | "succeeded" | "failed";

type ModelLists = Record<AnuvaadHubTask, string[]>;
const requestStates = new Map<string, Exclude<AnuvaadHubRequestState, "not_attempted">>();

export function recordAnuvaadHubRequest(task: AnuvaadHubTask, model: string, state: "succeeded" | "failed"): void {
  requestStates.set(`${task}:${model}`, state);
}

export function getAnuvaadHubModelRequestStates(models: ModelLists): Record<AnuvaadHubTask, Record<string, AnuvaadHubRequestState>> {
  return Object.fromEntries(
    (Object.keys(models) as AnuvaadHubTask[]).map((task) => [
      task,
      Object.fromEntries(models[task].map((model) => [model, requestStates.get(`${task}:${model}`) ?? "not_attempted"])),
    ]),
  ) as Record<AnuvaadHubTask, Record<string, AnuvaadHubRequestState>>;
}
