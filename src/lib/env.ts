import { homedir } from "node:os";
import { join } from "node:path";
import { AxiError } from "axi-sdk-js";
import {
  DEFAULT_MARKETPLACE_ID,
  endpointFor,
  resolveRegionForMarketplace,
  type SpRegion,
} from "../data/marketplaces.js";

export type SpEnvMode = "production" | "sandbox";

export const DEFAULT_TOKEN_URL = "https://api.amazon.com/auth/o2/token";

export const ENV_KEYS = {
  // Production LWA credentials
  clientId: "AMAZON_LWA_CLIENT_ID",
  clientSecret: "AMAZON_LWA_CLIENT_SECRET",
  refreshToken: "AMAZON_LWA_REFRESH_TOKEN",
  // Defaults
  sellerId: "AMAZON_SELLER_ID",
  marketplaceId: "AMAZON_MARKETPLACE_ID",
  // Sandbox credentials
  sandboxAppId: "AMAZON_SANDBOX_APP_ID",
  sandboxClientId: "AMAZON_SANDBOX_CLIENT_ID",
  sandboxClientSecret: "AMAZON_SANDBOX_CLIENT_SECRET",
  sandboxRefreshToken: "AMAZON_SANDBOX_REFRESH_TOKEN",
  // Optional overrides
  envMode: "AMAZON_SP_ENV",
  region: "AMAZON_SP_REGION",
  endpoint: "AMAZON_SP_ENDPOINT",
  tokenUrl: "AMAZON_SP_TOKEN_URL",
  cacheDir: "AMAZON_SP_CACHE_DIR",
} as const;

export function defaultCacheDir(): string {
  const xdg = process.env.XDG_CACHE_HOME?.trim();
  if (xdg) return join(xdg, "amazon-sp-axi");
  return join(homedir(), ".cache", "amazon-sp-axi");
}

export function resolveCacheDir(env: NodeJS.ProcessEnv = process.env): string | null {
  const raw = env[ENV_KEYS.cacheDir]?.trim();
  if (!raw) return defaultCacheDir();
  if (raw.toLowerCase() === "off" || raw.toLowerCase() === "none" || raw === "0") {
    return null;
  }
  return raw;
}

/**
 * Validates an override URL: HTTPS only, no embedded credentials, query, or fragment.
 * Always called BEFORE any try/catch that maps errors to NETWORK_ERROR.
 */
export function validateOverrideUrl(raw: string, label: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new AxiError(`${label} must be a valid URL.`, "VALIDATION_ERROR");
  }
  if (parsed.protocol !== "https:") {
    throw new AxiError(`${label} must use HTTPS.`, "VALIDATION_ERROR");
  }
  if (parsed.username || parsed.password) {
    throw new AxiError(`${label} must not contain embedded credentials.`, "VALIDATION_ERROR");
  }
  if (parsed.search || parsed.hash) {
    throw new AxiError(`${label} must not include a query string or fragment.`, "VALIDATION_ERROR");
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, "");
}

export function resolveEnvMode(
  override?: SpEnvMode,
  env: NodeJS.ProcessEnv = process.env,
): SpEnvMode {
  if (override) return override;
  const raw = env[ENV_KEYS.envMode]?.trim().toLowerCase();
  if (!raw || raw === "production" || raw === "prod") return "production";
  if (raw === "sandbox" || raw === "sbx" || raw === "test") return "sandbox";
  throw new AxiError(
    `${ENV_KEYS.envMode} must be "production" or "sandbox" (got "${raw}").`, "VALIDATION_ERROR",
  );
}

export function resolveRegion(
  override?: string,
  marketplaceId?: string,
  env: NodeJS.ProcessEnv = process.env,
): SpRegion {
  const candidate = (override ?? env[ENV_KEYS.region])?.trim().toLowerCase();
  if (candidate) {
    if (candidate === "na" || candidate === "eu" || candidate === "fe") {
      return candidate;
    }
    throw new AxiError(
      `region must be "na", "eu", or "fe" (got "${candidate}").`, "VALIDATION_ERROR",
    );
  }
  return resolveRegionForMarketplace(marketplaceId ?? env[ENV_KEYS.marketplaceId] ?? DEFAULT_MARKETPLACE_ID);
}

export function resolveEndpoint(opts: {
  mode: SpEnvMode;
  region: SpRegion;
  endpointOverride?: string;
  env?: NodeJS.ProcessEnv;
}): string {
  const env = opts.env ?? process.env;
  const raw = opts.endpointOverride?.trim() || env[ENV_KEYS.endpoint]?.trim();
  if (raw) return validateOverrideUrl(raw, ENV_KEYS.endpoint);
  return endpointFor(opts.region, opts.mode);
}

export function resolveTokenUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env[ENV_KEYS.tokenUrl]?.trim();
  if (raw) return validateOverrideUrl(raw, ENV_KEYS.tokenUrl);
  return DEFAULT_TOKEN_URL;
}

export function resolveMarketplaceId(
  override?: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return override?.trim() || env[ENV_KEYS.marketplaceId]?.trim() || DEFAULT_MARKETPLACE_ID;
}

export function resolveSellerId(
  override?: string,
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  return override?.trim() || env[ENV_KEYS.sellerId]?.trim() || undefined;
}
