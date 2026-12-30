import { AxiError } from "axi-sdk-js";
import { ENV_KEYS, type SpEnvMode } from "./env.js";

export interface ResolvedCredentials {
  mode: SpEnvMode;
  clientId: string;
  clientSecret: string;
  refreshToken?: string;
  appId?: string;
}

/**
 * Redacts SP-API secrets and token patterns from error messages and logs.
 */
export function redact(text: string, secrets: Array<string | undefined> = []): string {
  let out = text;
  for (const s of secrets) {
    if (s && s.length >= 6) {
      out = out.split(s).join("[REDACTED]");
    }
  }
  out = out.replace(/Atzr\|[A-Za-z0-9._-]+/g, "Atzr|[REDACTED]");
  out = out.replace(/Atza\|[A-Za-z0-9._-]+/g, "Atza|[REDACTED]");
  out = out.replace(/amzn1\.oa2-cs\.v1\.[A-Za-z0-9._-]+/g, "amzn1.oa2-cs.v1.[REDACTED]");
  out = out.replace(/("?(?:access_token|refresh_token|client_secret|restrictedDataToken|x-amz-access-token)"?\s*[:=]\s*"?)[^"\s,&}]+/gi, "$1[REDACTED]");
  return out;
}

export function resolveCredentials(
  mode: SpEnvMode,
  env: NodeJS.ProcessEnv = process.env,
): ResolvedCredentials {
  if (mode === "sandbox") {
    const clientId = env[ENV_KEYS.sandboxClientId]?.trim() || env[ENV_KEYS.clientId]?.trim();
    const clientSecret = env[ENV_KEYS.sandboxClientSecret]?.trim() || env[ENV_KEYS.clientSecret]?.trim();
    const refreshToken = env[ENV_KEYS.sandboxRefreshToken]?.trim() || env[ENV_KEYS.refreshToken]?.trim();
    const appId = env[ENV_KEYS.sandboxAppId]?.trim();
    if (!clientId || !clientSecret) {
      throw new AxiError(
        `Missing sandbox credentials. Set ${ENV_KEYS.sandboxClientId} and ${ENV_KEYS.sandboxClientSecret} (or production ${ENV_KEYS.clientId} / ${ENV_KEYS.clientSecret}).`, "AUTH_ERROR",
      );
    }
    return { mode, clientId, clientSecret, refreshToken, appId };
  }

  const clientId = env[ENV_KEYS.clientId]?.trim();
  const clientSecret = env[ENV_KEYS.clientSecret]?.trim();
  const refreshToken = env[ENV_KEYS.refreshToken]?.trim();
  if (!clientId || !clientSecret || !refreshToken) {
    const missing: string[] = [];
    if (!clientId) missing.push(ENV_KEYS.clientId);
    if (!clientSecret) missing.push(ENV_KEYS.clientSecret);
    if (!refreshToken) missing.push(ENV_KEYS.refreshToken);
    throw new AxiError(
      `Missing production SP-API credentials: ${missing.join(", ")}. Run with --sandbox to use sandbox credentials or set the missing environment variables.`, "AUTH_ERROR",
    );
  }
  return { mode, clientId, clientSecret, refreshToken };
}

export function credentialStatus(env: NodeJS.ProcessEnv = process.env): {
  productionReady: boolean;
  sandboxReady: boolean;
  hasSellerId: boolean;
  hasMarketplaceId: boolean;
  missingProduction: string[];
  missingSandbox: string[];
} {
  const missingProduction: string[] = [];
  if (!env[ENV_KEYS.clientId]?.trim()) missingProduction.push(ENV_KEYS.clientId);
  if (!env[ENV_KEYS.clientSecret]?.trim()) missingProduction.push(ENV_KEYS.clientSecret);
  if (!env[ENV_KEYS.refreshToken]?.trim()) missingProduction.push(ENV_KEYS.refreshToken);

  const missingSandbox: string[] = [];
  if (!env[ENV_KEYS.sandboxClientId]?.trim()) missingSandbox.push(ENV_KEYS.sandboxClientId);
  if (!env[ENV_KEYS.sandboxClientSecret]?.trim()) missingSandbox.push(ENV_KEYS.sandboxClientSecret);

  return {
    productionReady: missingProduction.length === 0,
    sandboxReady: missingSandbox.length === 0,
    hasSellerId: Boolean(env[ENV_KEYS.sellerId]?.trim()),
    hasMarketplaceId: Boolean(env[ENV_KEYS.marketplaceId]?.trim()),
    missingProduction,
    missingSandbox,
  };
}
