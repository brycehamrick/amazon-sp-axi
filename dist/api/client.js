import { AxiError } from "axi-sdk-js";
import { redact, resolveCredentials } from "../lib/auth.js";
import { resolveCacheDir, resolveEndpoint, resolveEnvMode, resolveMarketplaceId, resolveRegion, resolveSellerId, resolveTokenUrl, } from "../lib/env.js";
import { VERSION } from "../version.js";
import { clearCachedToken, getLwaAccessToken } from "./token.js";
import { recordApiCall } from "./usage.js";
const DEFAULT_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 5000;
function mapStatusToAxiCode(status) {
    if (status === 400)
        return "VALIDATION_ERROR";
    if (status === 401 || status === 403)
        return "AUTH_ERROR";
    if (status === 404)
        return "NOT_FOUND";
    if (status === 429)
        return "RATE_LIMITED";
    return "API_ERROR";
}
function buildQueryString(query) {
    if (!query)
        return "";
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === "")
            continue;
        if (Array.isArray(value)) {
            if (value.length > 0)
                params.set(key, value.map(String).join(","));
        }
        else if (typeof value === "object") {
            params.set(key, JSON.stringify(value));
        }
        else {
            params.set(key, String(value));
        }
    }
    const qs = params.toString();
    return qs ? `?${qs}` : "";
}
function parseSpApiErrorMessage(status, bodyText, secrets) {
    let msg = bodyText;
    try {
        const parsed = JSON.parse(bodyText);
        if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
            msg = parsed.errors
                .map((e) => [e.code, e.message, e.details].filter(Boolean).join(": "))
                .join(" | ");
        }
    }
    catch {
        // keep raw text
    }
    return `SP-API request failed (${status}): ${redact(msg, secrets).slice(0, 500)}`;
}
function defaultSleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
export class SpApiClient {
    env;
    fetchImpl;
    sleepImpl;
    constructor(config = {}) {
        this.env = config.env ?? process.env;
        this.fetchImpl = config.fetchImpl ?? fetch;
        this.sleepImpl = config.sleepImpl ?? defaultSleep;
    }
    marketplaceId(override) {
        return resolveMarketplaceId(override, this.env);
    }
    sellerId(override) {
        return resolveSellerId(override, this.env);
    }
    envMode(override) {
        return resolveEnvMode(override, this.env);
    }
    async request(opts) {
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
            const headers = {
                accept: "application/json",
                "user-agent": `amazon-sp-axi/${VERSION} (Language=Node.js/${process.version})`,
                "x-amz-access-token": accessToken,
                ...(hasBody ? { "content-type": "application/json" } : {}),
                ...(opts.headers ?? {}),
            };
            let response;
            try {
                response = await this.fetchImpl(url, {
                    method,
                    headers,
                    body: serializedBody,
                });
            }
            catch (err) {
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
                throw new AxiError(parseSpApiErrorMessage(response.status, text, [...secrets, accessToken]), mapStatusToAxiCode(response.status));
            }
            if (!text.trim()) {
                return { ok: true, status: response.status };
            }
            try {
                return JSON.parse(text);
            }
            catch {
                return { raw: text };
            }
        }
    }
    /**
     * Downloads a pre-signed document URL (for Reports / Data Kiosk / Feeds).
     * Does not attach LWA headers since the URL is pre-signed.
     */
    async downloadDocument(url) {
        let parsed;
        try {
            parsed = new URL(url);
        }
        catch {
            throw new AxiError("Document URL must be a valid HTTPS URL.", "VALIDATION_ERROR");
        }
        if (parsed.protocol !== "https:") {
            throw new AxiError("Document URL must use HTTPS.", "VALIDATION_ERROR");
        }
        let response;
        try {
            response = await this.fetchImpl(url, { method: "GET" });
        }
        catch (err) {
            throw new AxiError(`Failed to download document: ${err instanceof Error ? err.message : String(err)}`, "NETWORK_ERROR");
        }
        if (!response.ok) {
            throw new AxiError(`Document download failed (${response.status}).`, mapStatusToAxiCode(response.status));
        }
        return response.text();
    }
}
