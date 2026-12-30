import { SpApiClient } from "./api/client.js";
import { resolveCacheDir } from "./lib/env.js";
export function getCommandContext(env = process.env) {
    return {
        client: new SpApiClient({ env }),
        env,
        cacheDir: resolveCacheDir(env),
    };
}
