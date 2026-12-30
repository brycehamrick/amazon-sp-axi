import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const INVENTORY_HELP = `amazon-sp-axi inventory - FBA Inventory API (v1)

subcommands:
  inventory summaries [--skus <csv>] [--details] [--next-token <t>]
  inventory create --body <json> --confirm
  inventory add --body <json> --confirm
  inventory delete <sellerSku> --confirm

examples:
  amazon-sp-axi inventory summaries --details
  amazon-sp-axi inventory summaries --skus SKU1,SKU2`;
export async function inventoryCommand(args, ctx) {
    if (args.length === 0)
        return INVENTORY_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "summaries") {
        const parsed = parseArgs(rest, { booleanFlags: ["details"], valueFlags: ["skus", "next-token", "start-date"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "fbaInventory", "getInventorySummaries", {
            queryParams: {
                granularityType: "Marketplace",
                granularityId: marketplaceId,
                marketplaceIds: marketplaceId,
                details: parsed.flags.details ? "true" : undefined,
                sellerSkus: getStringFlag(parsed.flags, "skus"),
                startDateTime: getStringFlag(parsed.flags, "start-date"),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const payload = asRecord(data.payload);
            const summaries = asArray(payload.inventorySummaries);
            if (summaries.length === 0) {
                return formatEmpty("No FBA inventory summaries found.", ["amazon-sp-axi inventory summaries --details"]);
            }
            const rows = summaries.map((s) => ({
                sku: s.sellerSku,
                asin: s.asin,
                fnsku: s.fnSku,
                condition: s.condition,
                total_qty: s.totalQuantity,
                name: s.productName,
            }));
            return {
                count: rows.length,
                next_token: asRecord(data.pagination).nextToken ?? null,
                summaries: stableRows(rows, ["sku", "asin", "fnsku", "condition", "total_qty", "name"]),
            };
        });
    }
    if (sub === "create" || sub === "add") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const opId = sub === "create" ? "createInventoryItem" : "addInventory";
        const raw = await callSchemaOp(ctx, parsed, "fbaInventory", opId, { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "delete") {
        const parsed = parseArgs(rest);
        const sellerSku = requirePositional(parsed.positionals[0], "sellerSku");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "fbaInventory", "deleteInventoryItem", {
            pathParams: { sellerSku },
            queryParams: { marketplaceId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("inventory", sub, ["summaries", "create", "add", "delete"]);
}
