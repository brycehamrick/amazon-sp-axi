import { SpApiClient } from "./api/client.js";
import { resolveCacheDir } from "./lib/env.js";

export interface CommandContext {
  client: SpApiClient;
  env: NodeJS.ProcessEnv;
  cacheDir: string | null;
}

export function getCommandContext(env: NodeJS.ProcessEnv = process.env): CommandContext {
  return {
    client: new SpApiClient({ env }),
    env,
    cacheDir: resolveCacheDir(env),
  };
}
