import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const CATALOG_HELP = `amazon-sp-axi catalog - Catalog Items API (2022-04-01)

subcommands:
  catalog search <keywords> [--brand <csv>] [--identifiers <csv>] [--identifiers-type <t>] [--included <csv>] [--page-size <n>] [--page-token <t>]
  catalog get <asin> [--included <csv>] [--locale <loc>]

examples:
  amazon-sp-axi catalog search "stainless water bottle" --page-size 10
  amazon-sp-axi catalog get B08N5WRWNW --included summaries,attributes,images,salesRanks`;
export async function catalogCommand(args, ctx) {
    if (args.length === 0)
        return CATALOG_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "search") {
        const parsed = parseArgs(rest, {
            valueFlags: ["brand", "identifiers", "identifiers-type", "included", "page-size", "page-token", "locale"],
        });
        const keywords = parsed.positionals.join(" ").trim() || undefined;
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "catalogItems_2022-04-01", "searchCatalogItems", {
            queryParams: {
                marketplaceIds: marketplaceId,
                keywords,
                brandNames: getStringFlag(parsed.flags, "brand"),
                identifiers: getStringFlag(parsed.flags, "identifiers"),
                identifiersType: getStringFlag(parsed.flags, "identifiers-type"),
                includedData: getStringFlag(parsed.flags, "included") ?? "summaries,identifiers",
                pageSize: parseIntFlag(getStringFlag(parsed.flags, "page-size"), "page-size", { min: 1, max: 20 }),
                pageToken: getStringFlag(parsed.flags, "page-token"),
                locale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const items = asArray(data.items);
            if (items.length === 0) {
                return formatEmpty("No catalog items matched the query.", ["amazon-sp-axi catalog search <keywords>"]);
            }
            const rows = items.map((it) => {
                const summaries = asArray(it.summaries);
                const s = asRecord(summaries[0]);
                return {
                    asin: it.asin,
                    brand: s.brandName,
                    product_type: s.productType ?? s.itemClassification,
                    title: s.itemName,
                };
            });
            return {
                number_of_results: data.numberOfResults ?? rows.length,
                count: rows.length,
                items: stableRows(rows, ["asin", "brand", "product_type", "title"]),
                help: [`amazon-sp-axi catalog get ${String(rows[0].asin ?? "")}`],
            };
        });
    }
    if (sub === "get") {
        const parsed = parseArgs(rest, { valueFlags: ["included", "locale"] });
        const asin = requirePositional(parsed.positionals[0], "asin");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "catalogItems_2022-04-01", "getCatalogItem", {
            pathParams: { asin },
            queryParams: {
                marketplaceIds: marketplaceId,
                includedData: getStringFlag(parsed.flags, "included") ?? "summaries,identifiers,salesRanks",
                locale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (data) => data);
    }
    throw unknownSubcommand("catalog", sub, ["search", "get"]);
}
