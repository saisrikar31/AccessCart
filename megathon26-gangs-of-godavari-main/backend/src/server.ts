import { createApp } from "./app.js";
import { env, validateEnvOrThrow } from "./config/env.js";

validateEnvOrThrow(env);
const app = createApp();
app.listen(env.PORT, () => {
  console.log(`AccessCart backend listening on port ${env.PORT} (env: ${env.NODE_ENV})`);
});
