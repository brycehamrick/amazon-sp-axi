import { SP_API_MODELS, SP_API_OPERATIONS } from "../data/operations.js";
import { SP_MARKETPLACES } from "../data/marketplaces.js";
import { credentialStatus } from "../lib/auth.js";
import { resolveEnvMode, resolveMarketplaceId, resolveRegion } from "../lib/env.js";
import { readDailyUsage } from "../api/usage.js";
export function homeCommand(_args, ctx) {
    const status = credentialStatus(ctx.env);
    const mode = (() => {
        try {
            return resolveEnvMode(undefined, ctx.env);
        }
        catch {
            return "invalid";
        }
    })();
    const marketplaceId = resolveMarketplaceId(undefined, ctx.env);
    const region = (() => {
        try {
            return resolveRegion(undefined, marketplaceId, ctx.env);
        }
        catch {
            return "na";
        }
    })();
    const usage = readDailyUsage(ctx.cacheDir);
    const latestModels = SP_API_MODELS.filter((m) => m.latestInDir).length;
    return {
        tool: "amazon-sp-axi",
        mode,
        region,
        marketplace_id: marketplaceId,
        auth: {
            production_ready: status.productionReady,
            sandbox_ready: status.sandboxReady,
            has_seller_id: status.hasSellerId,
            has_marketplace_id: status.hasMarketplaceId,
        },
        spec_coverage: {
            api_families: latestModels,
            total_versions: SP_API_MODELS.length,
            total_operations: SP_API_OPERATIONS.length,
            marketplaces: SP_MARKETPLACES.length,
        },
        daily_usage: {
            date: usage.date,
            calls: usage.count,
            last_endpoint: usage.lastEndpoint ?? null,
        },
        help: [
            "amazon-sp-axi spec models",
            "amazon-sp-axi spec search orders",
            "amazon-sp-axi sellers participations",
            "amazon-sp-axi orders list --created-after 2026-01-01T00:00:00Z",
            "amazon-sp-axi marketplaces",
        ],
    };
}
