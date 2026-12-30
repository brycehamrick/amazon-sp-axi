import { getStringFlag, parseArgs } from "../lib/args.js";
import { requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const PRODUCT_TYPES_HELP = `amazon-sp-axi product-types - Product Type Definitions API (2020-09-01)

subcommands:
  product-types search [--keywords <q>] [--item-name <q>] [--locale <loc>]
  product-types get <productType> [--requirements <r>] [--locale <loc>]

examples:
  amazon-sp-axi product-types search --keywords "shoes"
  amazon-sp-axi product-types get LUGGAGE`;
export async function productTypesCommand(args, ctx) {
    if (args.length === 0)
        return PRODUCT_TYPES_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "search") {
        const parsed = parseArgs(rest, { valueFlags: ["keywords", "item-name", "locale"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "definitionsProductTypes_2020-09-01", "searchDefinitionsProductTypes", {
            queryParams: {
                marketplaceIds: marketplaceId,
                keywords: getStringFlag(parsed.flags, "keywords"),
                itemName: getStringFlag(parsed.flags, "item-name"),
                locale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const types = asArray(data.productTypes);
            if (types.length === 0) {
                return formatEmpty("No product types matched.", ["amazon-sp-axi product-types search"]);
            }
            return {
                count: types.length,
                product_types: stableRows(types.map((t) => ({ name: t.name, display_name: t.displayName })), ["name", "display_name"]),
                help: [`amazon-sp-axi product-types get ${String(types[0].name ?? "")}`],
            };
        });
    }
    if (sub === "get") {
        const parsed = parseArgs(rest, { valueFlags: ["requirements", "locale"] });
        const productType = requirePositional(parsed.positionals[0], "productType");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "definitionsProductTypes_2020-09-01", "getDefinitionsProductType", {
            pathParams: { productType },
            queryParams: {
                marketplaceIds: marketplaceId,
                requirements: getStringFlag(parsed.flags, "requirements"),
                locale: getStringFlag(parsed.flags, "locale"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("product-types", sub, ["search", "get"]);
}
