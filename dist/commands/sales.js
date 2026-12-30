import { getStringFlag, parseArgs } from "../lib/args.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const SALES_HELP = `amazon-sp-axi sales - Sales API (v1)

subcommands:
  sales metrics --interval <iso--iso> --granularity <Hour|Day|Week|Month|Year|Total> [--asin <asin>] [--sku <sku>] [--buyer-type <All|B2B|B2C>]

examples:
  amazon-sp-axi sales metrics --interval 2026-01-01T00:00:00Z--2026-01-31T23:59:59Z --granularity Day`;
export async function salesCommand(args, ctx) {
    if (args.length === 0)
        return SALES_HELP;
    const sub = args[0];
    if (sub !== "metrics")
        throw unknownSubcommand("sales", sub, ["metrics"]);
    const parsed = parseArgs(args.slice(1), {
        valueFlags: ["interval", "granularity", "granularity-tz", "buyer-type", "fulfillment-network", "asin", "sku"],
    });
    const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
    const raw = await callSchemaOp(ctx, parsed, "sales", "getOrderMetrics", {
        queryParams: {
            marketplaceIds: marketplaceId,
            interval: getStringFlag(parsed.flags, "interval"),
            granularity: getStringFlag(parsed.flags, "granularity") ?? "Day",
            granularityTimeZone: getStringFlag(parsed.flags, "granularity-tz"),
            buyerType: getStringFlag(parsed.flags, "buyer-type"),
            fulfillmentNetwork: getStringFlag(parsed.flags, "fulfillment-network"),
            asin: getStringFlag(parsed.flags, "asin"),
            sku: getStringFlag(parsed.flags, "sku"),
        },
    });
    return finishResponse(raw, parsed, (data) => {
        const metrics = asArray(data.payload);
        if (metrics.length === 0) {
            return formatEmpty("No sales metrics returned for the given interval.", [
                "amazon-sp-axi sales metrics --interval 2026-01-01T00:00:00Z--2026-01-31T23:59:59Z --granularity Day",
            ]);
        }
        return {
            count: metrics.length,
            metrics: stableRows(metrics.map((m) => ({
                interval: m.interval,
                units: m.unitCount,
                orders: m.orderCount,
                order_items: m.orderItemCount,
                total_sales: asRecord(m.totalSales).amount ?? null,
                currency: asRecord(m.totalSales).currencyCode ?? null,
            })), ["interval", "units", "orders", "order_items", "total_sales", "currency"]),
        };
    });
}
