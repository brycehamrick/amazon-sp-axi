import { SpApiClient } from "../src/api/client.js";
import type { CommandContext } from "../src/context.js";

export interface RecordedCall {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

export function testEnv(overrides: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    AMAZON_LWA_CLIENT_ID: "amzn1.application-oa2-client.test-id",
    AMAZON_LWA_CLIENT_SECRET: "amzn1.oa2-cs.v1.test-secret-value",
    AMAZON_LWA_REFRESH_TOKEN: "Atzr|test-refresh-token-value",
    AMAZON_SELLER_ID: "ATESTSELLER123",
    AMAZON_MARKETPLACE_ID: "ATVPDKIKX0DER",
    AMAZON_SP_CACHE_DIR: "off",
    ...overrides,
  };
}

export function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

export function harness(
  handler: (call: RecordedCall, index: number) => Response | Promise<Response>,
  envOverrides: Record<string, string> = {},
): { ctx: CommandContext; calls: RecordedCall[]; env: NodeJS.ProcessEnv } {
  const calls: RecordedCall[] = [];
  const env = testEnv(envOverrides);
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const headers: Record<string, string> = {};
    if (init?.headers) {
      const h = new Headers(init.headers);
      h.forEach((v, k) => { headers[k] = v; });
    }
    const call: RecordedCall = {
      url,
      method: (init?.method ?? "GET").toUpperCase(),
      headers,
      body: typeof init?.body === "string" ? init.body : undefined,
    };
    calls.push(call);
    if (url.includes("/auth/o2/token")) {
      return jsonResponse({ access_token: "Atza|mock-access-token", expires_in: 3600 });
    }
    return handler(call, calls.length - 1);
  };
  const client = new SpApiClient({
    env,
    fetchImpl,
    sleepImpl: async () => {},
  });
  return {
    ctx: { client, env, cacheDir: null },
    calls,
    env,
  };
}
