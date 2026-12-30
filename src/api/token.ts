import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AxiError } from "axi-sdk-js";
import { redact, type ResolvedCredentials } from "../lib/auth.js";

export type FetchLike = typeof fetch;

const EXPIRY_BUFFER_MS = 60_000;

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

export interface TokenOptions {
  creds: ResolvedCredentials;
  tokenUrl: string;
  cacheDir: string | null;
  fetchImpl?: FetchLike;
  scope?: string;
  forceRefresh?: boolean;
}

function cacheFilePath(cacheDir: string, creds: ResolvedCredentials, tokenUrl: string, scope?: string): string {
  const key = createHash("sha256")
    .update(`${creds.clientId}|${creds.mode}|${tokenUrl}|${scope ?? "refresh"}`)
    .digest("hex")
    .slice(0, 24);
  return join(cacheDir, `lwa-token-${key}.json`);
}

function readCached(filePath: string): CachedToken | null {
  try {
    const raw = readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<CachedToken>;
    if (
      typeof parsed.accessToken === "string" &&
      typeof parsed.expiresAt === "number" &&
      parsed.expiresAt > Date.now() + EXPIRY_BUFFER_MS
    ) {
      return { accessToken: parsed.accessToken, expiresAt: parsed.expiresAt };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCached(cacheDir: string, filePath: string, token: CachedToken): void {
  try {
    mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
    writeFileSync(filePath, JSON.stringify(token), { encoding: "utf8", mode: 0o600 });
    chmodSync(filePath, 0o600);
  } catch {
    // Non-fatal: CLI still works without disk cache.
  }
}

export function clearCachedToken(cacheDir: string | null, creds: ResolvedCredentials, tokenUrl: string, scope?: string): void {
  if (!cacheDir) return;
  try {
    unlinkSync(cacheFilePath(cacheDir, creds, tokenUrl, scope));
  } catch {
    // ignore missing file
  }
}

export async function getLwaAccessToken(opts: TokenOptions): Promise<string> {
  const { creds, tokenUrl, cacheDir, scope, forceRefresh } = opts;
  const fetchImpl = opts.fetchImpl ?? fetch;

  const filePath = cacheDir ? cacheFilePath(cacheDir, creds, tokenUrl, scope) : null;
  if (filePath && !forceRefresh) {
    const hit = readCached(filePath);
    if (hit) return hit.accessToken;
  }

  const form = new URLSearchParams();
  if (scope) {
    form.set("grant_type", "client_credentials");
    form.set("scope", scope);
  } else if (creds.refreshToken) {
    form.set("grant_type", "refresh_token");
    form.set("refresh_token", creds.refreshToken);
  } else {
    throw new AxiError(
      "No refresh token configured. Set AMAZON_LWA_REFRESH_TOKEN (or AMAZON_SANDBOX_REFRESH_TOKEN for sandbox refresh-token calls).", "AUTH_ERROR",
    );
  }
  form.set("client_id", creds.clientId);
  form.set("client_secret", creds.clientSecret);

  let response: Response;
  try {
    response = await fetchImpl(tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: form.toString(),
    });
  } catch (err) {
    const msg = redact(err instanceof Error ? err.message : String(err), [creds.clientSecret, creds.refreshToken]);
    throw new AxiError(`Failed to reach LWA token endpoint: ${msg}`, "NETWORK_ERROR");
  }

  const text = await response.text();
  if (!response.ok) {
    const safe = redact(text, [creds.clientSecret, creds.refreshToken]).slice(0, 300);
    throw new AxiError(
      `LWA token exchange failed (${response.status}): ${safe}`, response.status === 400 || response.status === 401 ? "AUTH_ERROR" : "API_ERROR",
    );
  }

  let data: { access_token?: string; expires_in?: number };
  try {
    data = JSON.parse(text) as { access_token?: string; expires_in?: number };
  } catch {
    throw new AxiError("LWA token endpoint returned invalid JSON.", "API_ERROR");
  }
  if (!data.access_token) {
    throw new AxiError("LWA token endpoint response did not include access_token.", "AUTH_ERROR");
  }

  const expiresInSec = typeof data.expires_in === "number" && data.expires_in > 0 ? data.expires_in : 3600;
  const cached: CachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  if (cacheDir && filePath) {
    writeCached(cacheDir, filePath, cached);
  }
  return cached.accessToken;
}
