import { describe, expect, it } from "vitest";
import { parseArgs, requireConfirm } from "../src/lib/args.js";
import { redact, resolveCredentials } from "../src/lib/auth.js";
import { parseCsv, parseIntFlag, parseJsonInput, parseKeyValuePairs } from "../src/lib/coerce.js";
import { resolveEndpoint, resolveRegion, validateOverrideUrl } from "../src/lib/env.js";
import { stableRows } from "../src/lib/output.js";
import { findOperation, listModels, searchOperations, validateAndBuildOperationRequest } from "../src/lib/spec.js";
import { SP_API_MODELS, SP_API_OPERATIONS } from "../src/data/operations.js";
import { testEnv } from "./helpers.js";

describe("env & url validation", () => {
  it("accepts valid HTTPS override URLs", () => {
    expect(validateOverrideUrl("https://example.com/sp-api/", "TEST")).toBe("https://example.com/sp-api");
  });

  it("rejects HTTP, credentials, query, and fragment", () => {
    expect(() => validateOverrideUrl("http://example.com", "TEST")).toThrow(/HTTPS/);
    expect(() => validateOverrideUrl("https://user:pass@example.com", "TEST")).toThrow(/credentials/);
    expect(() => validateOverrideUrl("https://example.com?a=1", "TEST")).toThrow(/query/);
    expect(() => validateOverrideUrl("https://example.com#hash", "TEST")).toThrow(/fragment/);
  });

  it("resolves region from marketplace id", () => {
    expect(resolveRegion(undefined, "ATVPDKIKX0DER", {})).toBe("na");
    expect(resolveRegion(undefined, "A1F83G8C2ARO7P", {})).toBe("eu");
    expect(resolveRegion(undefined, "A1VC38T7YXB528", {})).toBe("fe");
  });

  it("resolves production and sandbox endpoints", () => {
    expect(resolveEndpoint({ mode: "production", region: "na", env: {} })).toBe("https://sellingpartnerapi-na.amazon.com");
    expect(resolveEndpoint({ mode: "sandbox", region: "eu", env: {} })).toBe("https://sandbox.sellingpartnerapi-eu.amazon.com");
  });
});

describe("args & coerce", () => {
  it("parses flags and positionals", () => {
    const p = parseArgs(["get", "SKU-1", "--json", "--marketplace", "ATVPDKIKX0DER", "--sandbox"]);
    expect(p.positionals).toEqual(["get", "SKU-1"]);
    expect(p.json).toBe(true);
    expect(p.envMode).toBe("sandbox");
    expect(p.marketplaceId).toBe("ATVPDKIKX0DER");
  });

  it("rejects unknown flags and conflicting env flags", () => {
    expect(() => parseArgs(["--bogus"])).toThrow(/Unknown flag/);
    expect(() => parseArgs(["--sandbox", "--prod"])).toThrow(/both/);
  });

  it("gates mutations with requireConfirm", () => {
    expect(() => requireConfirm(false, "putItem")).toThrow(/--confirm/);
    expect(() => requireConfirm(true, "putItem")).not.toThrow();
  });

  it("coerces ints, csv, json, and key=value pairs", () => {
    expect(parseCsv("a, b, ,c")).toEqual(["a", "b", "c"]);
    expect(parseIntFlag("10", "max", { min: 1, max: 20 })).toBe(10);
    expect(() => parseIntFlag("99", "max", { min: 1, max: 20 })).toThrow(/<= 20/);
    expect(parseJsonInput('{"a":1}', "--body")).toEqual({ a: 1 });
    expect(parseKeyValuePairs(["k=v=2"], "--param")).toEqual({ k: "v=2" });
  });
});

describe("auth & redact", () => {
  it("redacts secrets and token patterns", () => {
    const raw = "secret=amzn1.oa2-cs.v1.abcdef123456 token=Atzr|secret_refresh access=Atza|secret_access";
    const out = redact(raw, ["my-custom-secret"]);
    expect(out).not.toContain("abcdef123456");
    expect(out).not.toContain("secret_refresh");
    expect(out).not.toContain("secret_access");
  });

  it("resolves production and sandbox credentials", () => {
    const prod = resolveCredentials("production", testEnv());
    expect(prod.mode).toBe("production");
    expect(prod.refreshToken).toBe("Atzr|test-refresh-token-value");

    const sbx = resolveCredentials("sandbox", {
      AMAZON_SANDBOX_CLIENT_ID: "sbx-id",
      AMAZON_SANDBOX_CLIENT_SECRET: "sbx-secret",
    });
    expect(sbx.mode).toBe("sandbox");
    expect(sbx.clientId).toBe("sbx-id");
  });
});

describe("output stableRows", () => {
  it("normalizes missing keys to null", () => {
    const rows = stableRows([{ a: 1 }, { a: 2, b: undefined, c: 3 }], ["a", "b", "c"]);
    expect(rows).toEqual([
      { a: 1, b: null, c: null },
      { a: 2, b: null, c: 3 },
    ]);
  });
});

describe("spec catalog & local OpenAPI validation", () => {
  it("bundles full SP-API catalog (73 models, 395 ops)", () => {
    expect(SP_API_MODELS.length).toBe(73);
    expect(SP_API_OPERATIONS.length).toBe(395);
    expect(listModels({ latestOnly: true }).length).toBe(55);
    expect(searchOperations("getOrders").length).toBeGreaterThan(0);
  });

  it("validates required path/query/body params locally", () => {
    const op = findOperation("ordersV0", "getOrder")!;
    expect(op).toBeDefined();
    expect(() => validateAndBuildOperationRequest(op, { pathParams: {}, queryParams: {} })).toThrow(/orderId/);
    const built = validateAndBuildOperationRequest(op, { pathParams: { orderId: "111-222-333" }, queryParams: {} });
    expect(built.resolvedPath).toBe("/orders/v0/orders/111-222-333");

    const putOp = findOperation("listingsItems_2021-08-01", "putListingsItem")!;
    expect(() =>
      validateAndBuildOperationRequest(putOp, {
        pathParams: { sellerId: "S1", sku: "SKU1" },
        queryParams: { marketplaceIds: "ATVPDKIKX0DER" },
      }),
    ).toThrow(/body/i);
  });
});
