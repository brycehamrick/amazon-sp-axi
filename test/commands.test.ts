import { describe, expect, it } from "vitest";
import { homeCommand } from "../src/commands/home.js";
import { specCommand } from "../src/commands/spec.js";
import { marketplacesCommand } from "../src/commands/marketplaces.js";
import { sellersCommand } from "../src/commands/sellers.js";
import { ordersCommand } from "../src/commands/orders.js";
import { listingsCommand } from "../src/commands/listings.js";
import { opCommand } from "../src/commands/op.js";
import { apiCommand } from "../src/commands/api.js";
import { setupCommand } from "../src/commands/setup.js";
import { harness, jsonResponse } from "./helpers.js";

describe("CLI commands", () => {
  it("home reports coverage and auth readiness", () => {
    const { ctx } = harness(() => jsonResponse({}));
    const res = homeCommand([], ctx) as Record<string, unknown>;
    expect(res.tool).toBe("amazon-sp-axi");
    expect((res.spec_coverage as Record<string, number>).total_operations).toBe(395);
  });

  it("spec browses models, ops, op details, and search", () => {
    const { ctx } = harness(() => jsonResponse({}));
    const models = specCommand(["models"], ctx) as Record<string, unknown>;
    expect(models.count).toBe(55);
    const op = specCommand(["op", "ordersV0", "getOrder"], ctx) as Record<string, unknown>;
    expect(op.method).toBe("GET");
    expect(op.path).toBe("/orders/v0/orders/{orderId}");
    const hits = specCommand(["search", "restricted"], ctx) as Record<string, unknown>;
    expect((hits.count as number)).toBeGreaterThan(0);
  });

  it("marketplaces returns reference data without credentials", () => {
    const { ctx } = harness(() => jsonResponse({}));
    const us = marketplacesCommand(["US"], ctx) as Record<string, unknown>;
    expect(us.id).toBe("ATVPDKIKX0DER");
    expect(us.region).toBe("na");
  });

  it("sellers participations formats tabular rows", async () => {
    const { ctx } = harness(() =>
      jsonResponse({
        payload: [
          {
            marketplace: { id: "ATVPDKIKX0DER", countryCode: "US", name: "United States", defaultCurrencyCode: "USD", domainName: "www.amazon.com" },
            participation: { isParticipating: true, hasSuspendedListings: false },
          },
        ],
      }),
    );
    const res = (await sellersCommand(["participations"], ctx)) as Record<string, unknown>;
    expect(res.count).toBe(1);
  });

  it("orders list validates and formats orders", async () => {
    const { ctx } = harness(() =>
      jsonResponse({
        payload: {
          Orders: [
            {
              AmazonOrderId: "111-2222222-3333333",
              OrderStatus: "Shipped",
              PurchaseDate: "2026-01-10T00:00:00Z",
              FulfillmentChannel: "AFN",
              NumberOfItemsShipped: 1,
              NumberOfItemsUnshipped: 0,
              OrderTotal: { CurrencyCode: "USD", Amount: "29.99" },
            },
          ],
        },
      }),
    );
    const res = (await ordersCommand(["list", "--created-after", "2026-01-01T00:00:00Z"], ctx)) as Record<string, unknown>;
    expect(res.count).toBe(1);
  });

  it("requires --confirm on mutations in listings, op, and api", async () => {
    const { ctx } = harness(() => jsonResponse({}));
    await expect(listingsCommand(["delete", "MY-SKU"], ctx)).rejects.toThrow(/--confirm/);
    await expect(
      opCommand(["listingsItems_2021-08-01", "deleteListingsItem", "--param", "sellerId=S1", "--param", "sku=K1", "--param", "marketplaceIds=ATVPDKIKX0DER"], ctx),
    ).rejects.toThrow(/--confirm/);
    await expect(apiCommand(["post", "/some/path"], ctx)).rejects.toThrow(/--confirm/);
  });

  it("setup status reports readiness", () => {
    const { ctx } = harness(() => jsonResponse({}));
    const res = setupCommand(["status"], ctx) as Record<string, unknown>;
    expect(res.productionReady).toBe(true);
  });
});
