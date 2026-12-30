import { describe, expect, it } from "vitest";
import { harness, jsonResponse } from "./helpers.js";

describe("SpApiClient", () => {
  it("attaches x-amz-access-token and routes by marketplace/mode", async () => {
    const { ctx, calls } = harness(() => jsonResponse({ payload: [] }));
    await ctx.client.request({ method: "GET", path: "/sellers/v1/marketplaceParticipations", marketplaceId: "A1F83G8C2ARO7P" });
    const apiCall = calls.find((c) => c.url.includes("/sellers/v1/"))!;
    expect(apiCall.url).toBe("https://sellingpartnerapi-eu.amazon.com/sellers/v1/marketplaceParticipations");
    expect(apiCall.headers["x-amz-access-token"]).toBe("Atza|mock-access-token");
  });

  it("retries once on 429 and succeeds", async () => {
    let attempts = 0;
    const { ctx } = harness(() => {
      attempts++;
      if (attempts === 1) return jsonResponse({ errors: [{ code: "QuotaExceeded" }] }, 429);
      return jsonResponse({ ok: true });
    });
    const res = await ctx.client.request({ method: "GET", path: "/sellers/v1/account" });
    expect(res).toEqual({ ok: true });
    expect(attempts).toBe(2);
  });

  it("maps 404 and redacts secrets on error", async () => {
    const { ctx } = harness(() =>
      jsonResponse({ errors: [{ code: "NotFound", message: "Missing Atzr|leak-token" }] }, 404),
    );
    await expect(ctx.client.request({ method: "GET", path: "/orders/v0/orders/bad" })).rejects.toThrow(/\[REDACTED\]/);
  });

  it("rejects non-HTTPS endpoint override before fetch", async () => {
    const { ctx, calls } = harness(() => jsonResponse({ ok: true }));
    await expect(
      ctx.client.request({ method: "GET", path: "/sellers/v1/account", endpoint: "http://insecure.example.com" }),
    ).rejects.toThrow(/HTTPS/);
    expect(calls.length).toBe(0);
  });
});
