import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const ORDERS_HELP = `amazon-sp-axi orders - Orders API (v0 and 2026-01-01)

subcommands:
  orders list [--created-after <iso>] [--updated-after <iso>] [--statuses <csv>] [--max <n>] [--next-token <t>]
  orders get <orderId>                    get a single order (v0)
  orders items <orderId> [--next-token]   list order line items
  orders address <orderId> [--rdt-token]  get shipping address (often requires RDT)
  orders buyer <orderId> [--rdt-token]    get buyer info (often requires RDT)
  orders regulated <orderId>              get regulated order info
  orders confirm-shipment <orderId> --body <json> --confirm
  orders update-status <orderId> --body <json> --confirm
  orders v2026-search [--query <json>]    searchOrders (orders_2026-01-01)
  orders v2026-get <orderId>              getOrder (orders_2026-01-01)

examples:
  amazon-sp-axi orders list --created-after 2026-01-01T00:00:00Z --max 20
  amazon-sp-axi orders get 111-2222222-3333333
  amazon-sp-axi orders items 111-2222222-3333333`;
export async function ordersCommand(args, ctx) {
    if (args.length === 0)
        return ORDERS_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "list") {
        const parsed = parseArgs(rest, {
            valueFlags: ["created-after", "created-before", "updated-after", "updated-before", "statuses", "max", "next-token", "fulfillment-channels"],
        });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const maxResults = parseIntFlag(getStringFlag(parsed.flags, "max"), "max", { min: 1, max: 100 });
        const raw = await callSchemaOp(ctx, parsed, "ordersV0", "getOrders", {
            queryParams: {
                MarketplaceIds: marketplaceId,
                CreatedAfter: getStringFlag(parsed.flags, "created-after"),
                CreatedBefore: getStringFlag(parsed.flags, "created-before"),
                LastUpdatedAfter: getStringFlag(parsed.flags, "updated-after"),
                LastUpdatedBefore: getStringFlag(parsed.flags, "updated-before"),
                OrderStatuses: getStringFlag(parsed.flags, "statuses"),
                FulfillmentChannels: getStringFlag(parsed.flags, "fulfillment-channels"),
                MaxResultsPerPage: maxResults,
                NextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const payload = asRecord(data.payload);
            const orders = asArray(payload.Orders);
            if (orders.length === 0) {
                return formatEmpty("No orders returned for the given filters.", [
                    "amazon-sp-axi orders list --created-after 2025-01-01T00:00:00Z",
                ]);
            }
            const rows = orders.map((o) => {
                const total = asRecord(o.OrderTotal);
                return {
                    order_id: o.AmazonOrderId,
                    status: o.OrderStatus,
                    purchase_date: o.PurchaseDate,
                    channel: o.FulfillmentChannel,
                    items_shipped: o.NumberOfItemsShipped,
                    items_unshipped: o.NumberOfItemsUnshipped,
                    total: total.Amount ? `${String(total.Amount)} ${String(total.CurrencyCode ?? "")}`.trim() : null,
                };
            });
            return {
                count: rows.length,
                next_token: payload.NextToken ?? null,
                orders: stableRows(rows, ["order_id", "status", "purchase_date", "channel", "items_shipped", "items_unshipped", "total"]),
                help: [
                    `amazon-sp-axi orders get ${String(rows[0].order_id ?? "")}`,
                    `amazon-sp-axi orders items ${String(rows[0].order_id ?? "")}`,
                ],
            };
        });
    }
    if (sub === "get") {
        const parsed = parseArgs(rest, { valueFlags: ["rdt-token"] });
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const raw = await callSchemaOp(ctx, parsed, "ordersV0", "getOrder", {
            pathParams: { orderId },
            restrictedDataToken: getStringFlag(parsed.flags, "rdt-token"),
        });
        return finishResponse(raw, parsed, (data) => ({
            ...asRecord(data.payload ?? data),
            help: [
                `amazon-sp-axi orders items ${orderId}`,
                `amazon-sp-axi orders address ${orderId}`,
            ],
        }));
    }
    if (sub === "items") {
        const parsed = parseArgs(rest, { valueFlags: ["next-token", "rdt-token"] });
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const raw = await callSchemaOp(ctx, parsed, "ordersV0", "getOrderItems", {
            pathParams: { orderId },
            queryParams: { NextToken: getStringFlag(parsed.flags, "next-token") },
            restrictedDataToken: getStringFlag(parsed.flags, "rdt-token"),
        });
        return finishResponse(raw, parsed, (data) => {
            const payload = asRecord(data.payload);
            const items = asArray(payload.OrderItems);
            if (items.length === 0) {
                return formatEmpty(`No line items found for order ${orderId}.`, [`amazon-sp-axi orders get ${orderId}`]);
            }
            return {
                order_id: orderId,
                count: items.length,
                next_token: payload.NextToken ?? null,
                items: stableRows(items.map((it) => {
                    const price = asRecord(it.ItemPrice);
                    return {
                        order_item_id: it.OrderItemId,
                        asin: it.ASIN,
                        sku: it.SellerSKU,
                        qty_ordered: it.QuantityOrdered,
                        qty_shipped: it.QuantityShipped,
                        price: price.Amount ? `${String(price.Amount)} ${String(price.CurrencyCode ?? "")}`.trim() : null,
                        title: it.Title,
                    };
                }), ["order_item_id", "asin", "sku", "qty_ordered", "qty_shipped", "price", "title"]),
            };
        });
    }
    if (sub === "address" || sub === "buyer" || sub === "regulated") {
        const parsed = parseArgs(rest, { valueFlags: ["rdt-token"] });
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const opId = sub === "address" ? "getOrderAddress" : sub === "buyer" ? "getOrderBuyerInfo" : "getOrderRegulatedInfo";
        const raw = await callSchemaOp(ctx, parsed, "ordersV0", opId, {
            pathParams: { orderId },
            restrictedDataToken: getStringFlag(parsed.flags, "rdt-token"),
        });
        return finishResponse(raw, parsed, (data) => asRecord(data.payload ?? data));
    }
    if (sub === "confirm-shipment" || sub === "update-status") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const opId = sub === "confirm-shipment" ? "confirmShipment" : "updateVerificationStatus";
        const raw = await callSchemaOp(ctx, parsed, "ordersV0", opId, {
            pathParams: { orderId },
            body,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "v2026-search") {
        const parsed = parseArgs(rest, { valueFlags: ["query"] });
        const query = parseJsonInput(getStringFlag(parsed.flags, "query"), "--query");
        const raw = await callSchemaOp(ctx, parsed, "orders_2026-01-01", "searchOrders", {
            queryParams: (query && typeof query === "object" && !Array.isArray(query)) ? query : {},
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "v2026-get") {
        const parsed = parseArgs(rest, { valueFlags: ["included-data"] });
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const raw = await callSchemaOp(ctx, parsed, "orders_2026-01-01", "getOrder", {
            pathParams: { orderId },
            queryParams: { includedData: getStringFlag(parsed.flags, "included-data") },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("orders", sub, [
        "list", "get", "items", "address", "buyer", "regulated",
        "confirm-shipment", "update-status", "v2026-search", "v2026-get",
    ]);
}
