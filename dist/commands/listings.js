import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, requireSellerId, unknownSubcommand } from "./shared.js";
export const LISTINGS_HELP = `amazon-sp-axi listings - Listings Items (2021-08-01) & Restrictions API

subcommands:
  listings get <sku> [--included <csv>] [--locale <loc>]
  listings search [--identifiers <csv>] [--identifiers-type <t>] [--page-size <n>] [--page-token <t>]
  listings put <sku> --body <json> --confirm
  listings patch <sku> --body <json> --confirm
  listings delete <sku> --confirm
  listings restrictions <asin> [--condition <c>] [--locale <loc>]

examples:
  amazon-sp-axi listings get MY-SKU
  amazon-sp-axi listings search --page-size 10
  amazon-sp-axi listings restrictions B08N5WRWNW`;
export async function listingsCommand(args, ctx) {
    if (args.length === 0)
        return LISTINGS_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "get") {
        const parsed = parseArgs(rest, { valueFlags: ["included", "locale"] });
        const sku = requirePositional(parsed.positionals[0], "sku");
        const sellerId = requireSellerId(ctx, parsed);
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "listingsItems_2021-08-01", "getListingsItem", {
            pathParams: { sellerId, sku },
            queryParams: {
                marketplaceIds: marketplaceId,
                includedData: getStringFlag(parsed.flags, "included") ?? "summaries,issues,offers,fulfillmentAvailability",
                issueLocale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "search") {
        const parsed = parseArgs(rest, {
            valueFlags: ["identifiers", "identifiers-type", "included", "page-size", "page-token", "locale", "status"],
        });
        const sellerId = requireSellerId(ctx, parsed);
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "listingsItems_2021-08-01", "searchListingsItems", {
            pathParams: { sellerId },
            queryParams: {
                marketplaceIds: marketplaceId,
                identifiers: getStringFlag(parsed.flags, "identifiers"),
                identifiersType: getStringFlag(parsed.flags, "identifiers-type"),
                includedData: getStringFlag(parsed.flags, "included") ?? "summaries,issues",
                pageSize: parseIntFlag(getStringFlag(parsed.flags, "page-size"), "page-size", { min: 1, max: 20 }),
                pageToken: getStringFlag(parsed.flags, "page-token"),
                issueLocale: getStringFlag(parsed.flags, "locale"),
                withIssueSeverity: undefined,
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const items = asArray(data.items);
            if (items.length === 0) {
                return formatEmpty("No listings returned.", ["amazon-sp-axi sellers participations"]);
            }
            const rows = items.map((it) => {
                const s = asRecord(asArray(it.summaries)[0]);
                return {
                    sku: it.sku,
                    asin: s.asin,
                    product_type: s.productType,
                    status: Array.isArray(s.status) ? s.status.join(",") : s.status,
                    issues: asArray(it.issues).length,
                    title: s.itemName,
                };
            });
            return {
                number_of_results: data.numberOfResults ?? rows.length,
                count: rows.length,
                listings: stableRows(rows, ["sku", "asin", "product_type", "status", "issues", "title"]),
                help: [`amazon-sp-axi listings get ${String(rows[0].sku ?? "")}`],
            };
        });
    }
    if (sub === "put" || sub === "patch") {
        const parsed = parseArgs(rest, { valueFlags: ["body", "mode", "included", "locale"] });
        const sku = requirePositional(parsed.positionals[0], "sku");
        const sellerId = requireSellerId(ctx, parsed);
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const opId = sub === "put" ? "putListingsItem" : "patchListingsItem";
        const raw = await callSchemaOp(ctx, parsed, "listingsItems_2021-08-01", opId, {
            pathParams: { sellerId, sku },
            queryParams: {
                marketplaceIds: marketplaceId,
                mode: getStringFlag(parsed.flags, "mode"),
                includedData: getStringFlag(parsed.flags, "included"),
                issueLocale: getStringFlag(parsed.flags, "locale"),
            },
            body,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "delete") {
        const parsed = parseArgs(rest, { valueFlags: ["locale"] });
        const sku = requirePositional(parsed.positionals[0], "sku");
        const sellerId = requireSellerId(ctx, parsed);
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "listingsItems_2021-08-01", "deleteListingsItem", {
            pathParams: { sellerId, sku },
            queryParams: {
                marketplaceIds: marketplaceId,
                issueLocale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "restrictions") {
        const parsed = parseArgs(rest, { valueFlags: ["condition", "locale"] });
        const asin = requirePositional(parsed.positionals[0], "asin");
        const sellerId = requireSellerId(ctx, parsed);
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "listingsRestrictions_2021-08-01", "getListingsRestrictions", {
            queryParams: {
                asin,
                sellerId,
                marketplaceIds: marketplaceId,
                conditionType: getStringFlag(parsed.flags, "condition"),
                reasonLocale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("listings", sub, ["get", "search", "put", "patch", "delete", "restrictions"]);
}
