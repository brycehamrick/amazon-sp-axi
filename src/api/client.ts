import { AxiError } from "axi-sdk-js";
import { redact, resolveCredentials } from "../lib/auth.js";
import {
  resolveCacheDir,
  resolveEndpoint,
  resolveEnvMode,
  resolveMarketplaceId,
  resolveRegion,
  resolveSellerId,
  resolveTokenUrl,
  type SpEnvMode,
} from "../lib/env.js";
import { VERSION } from "../version.js";
import { clearCachedToken, getLwaAccessToken, type FetchLike } from "./token.js";
import { recordApiCall } from "./usage.js";

export interface SpApiRequestOptions {
  method: string;
  path: string;
  query?: Record<string, unknown>;
  body?: unknown;
  headers?: Record<string, string>;
  /** Override with a Restricted Data Token (RDT) for PII endpoints. */
  restrictedDataToken?: string;
  /** Optional grantless LWA scope (e.g. sellingpartnerapi::notifications). */
  scope?: string;
  /** Per-command overrides */
  envMode?: SpEnvMode;
  region?: string;
  endpoint?: string;
  marketplaceId?: string;
}

export interface SpApiClientConfig {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: FetchLike;
  sleepImpl?: (ms: number) => Promise<void>;
}

const DEFAULT_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 5000;

function mapStatusToAxiCode(status: number): string {
  if (status === 400) return "VALIDATION_ERROR";
  if (status === 401 || status === 403) return "AUTH_ERROR";
  if (status === 404) return "NOT_FOUND";
  if (status === 429) return "RATE_LIMITED";
  return "API_ERROR";
}

function buildQueryString(query?: Record<string, unknown>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length > 0) params.set(key, value.map(String).join(","));
    } else if (typeof value === "object") {
      params.set(key, JSON.stringify(value));
    } else {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function parseSpApiErrorMessage(status: number, bodyText: string, secrets: Array<string | undefined>): string {
  let msg = bodyText;
  try {
    const parsed = JSON.parse(bodyText) as { errors?: Array<{ code?: string; message?: string; details?: string }> };
    if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
      msg = parsed.errors
        .map((e) => [e.code, e.message, e.details].filter(Boolean).join(": "))
        .join(" | ");
    }
  } catch {
    // keep raw text
  }
  return `SP-API request failed (${status}): ${redact(msg, secrets).slice(0, 500)}`;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class SpApiClient {
  private readonly env: NodeJS.ProcessEnv;
  private readonly fetchImpl: FetchLike;
  private readonly sleepImpl: (ms: number) => Promise<void>;

  constructor(config: SpApiClientConfig = {}) {
    this.env = config.env ?? process.env;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.sleepImpl = config.sleepImpl ?? defaultSleep;
  }

  marketplaceId(override?: string): string {
    return resolveMarketplaceId(override, this.env);
  }

  sellerId(override?: string): string | undefined {
    return resolveSellerId(override, this.env);
  }

  envMode(override?: SpEnvMode): SpEnvMode {
    return resolveEnvMode(override, this.env);
  }

  async request<T = unknown>(opts: SpApiRequestOptions): Promise<T> {
    // Validate env & override URLs BEFORE any try/catch that maps errors to NETWORK_ERROR.
    const mode = resolveEnvMode(opts.envMode, this.env);
    const region = resolveRegion(opts.region, opts.marketplaceId, this.env);
    const baseUrl = resolveEndpoint({
      mode,
      region,
      endpointOverride: opts.endpoint,
      env: this.env,
    });
    const tokenUrl = resolveTokenUrl(this.env);
    const cacheDir = resolveCacheDir(this.env);
    const creds = resolveCredentials(mode, this.env);
    const secrets = [creds.clientSecret, creds.refreshToken, opts.restrictedDataToken];

    const normalizedPath = opts.path.startsWith("/") ? opts.path : `/${opts.path}`;
    const url = `${baseUrl}${normalizedPath}${buildQueryString(opts.query)}`;
    const method = opts.method.toUpperCase();
    const hasBody = opts.body !== undefined && method !== "GET" && method !== "HEAD";
    const serializedBody = hasBody ? JSON.stringify(opts.body) : undefined;

    let accessToken = opts.restrictedDataToken
      ? opts.restrictedDataToken
      : await getLwaAccessToken({
          creds,
          tokenUrl,
          cacheDir,
          fetchImpl: this.fetchImpl,
          scope: opts.scope,
        });

    let refreshedOn401 = false;
    let retriedTransient = false;

    for (;;) {
      const headers: Record<string, string> = {
        accept: "application/json",
        "user-agent": `amazon-sp-axi/${VERSION} (Language=Node.js/${process.version})`,
        "x-amz-access-token": accessToken,
        ...(hasBody ? { "content-type": "application/json" } : {}),
        ...(opts.headers ?? {}),
      };

      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          method,
          headers,
          body: serializedBody,
        });
      } catch (err) {
        const msg = redact(err instanceof Error ? err.message : String(err), [...secrets, accessToken]);
        throw new AxiError(`SP-API network error on ${method} ${normalizedPath}: ${msg}`, "NETWORK_ERROR");
      }

      recordApiCall(cacheDir, `${method} ${normalizedPath}`);

      if (response.status === 401 && !refreshedOn401 && !opts.restrictedDataToken) {
        refreshedOn401 = true;
        clearCachedToken(cacheDir, creds, tokenUrl, opts.scope);
        accessToken = await getLwaAccessToken({
          creds,
          tokenUrl,
          cacheDir,
          fetchImpl: this.fetchImpl,
          scope: opts.scope,
          forceRefresh: true,
        });
        continue;
      }

      if ((response.status === 429 || response.status >= 500) && !retriedTransient) {
        retriedTransient = true;
        const retryAfter = response.headers.get("retry-after");
        const parsedMs = retryAfter ? Number.parseFloat(retryAfter) * 1000 : NaN;
        const delayMs = Number.isFinite(parsedMs) && parsedMs > 0
          ? Math.min(parsedMs, MAX_RETRY_DELAY_MS)
          : DEFAULT_RETRY_DELAY_MS;
        await this.sleepImpl(delayMs);
        continue;
      }

      const text = await response.text();
      if (!response.ok) {
        throw new AxiError(
          parseSpApiErrorMessage(response.status, text, [...secrets, accessToken]), mapStatusToAxiCode(response.status),
        );
      }

      if (!text.trim()) {
        return { ok: true, status: response.status } as T;
      }

      try {
        return JSON.parse(text) as T;
      } catch {
        return { raw: text } as T;
      }
    }
  }

  /**
   * Downloads a pre-signed document URL (for Reports / Data Kiosk / Feeds).
   * Does not attach LWA headers since the URL is pre-signed.
   */
  async downloadDocument(url: string): Promise<string> {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new AxiError("Document URL must be a valid HTTPS URL.", "VALIDATION_ERROR");
    }
    if (parsed.protocol !== "https:") {
      throw new AxiError("Document URL must use HTTPS.", "VALIDATION_ERROR");
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url, { method: "GET" });
    } catch (err) {
      throw new AxiError(
        `Failed to download document: ${err instanceof Error ? err.message : String(err)}`, "NETWORK_ERROR",
      );
    }
    if (!response.ok) {
      throw new AxiError(`Document download failed (${response.status}).`, mapStatusToAxiCode(response.status));
    }
    return response.text();
  }
}
