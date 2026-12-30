import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const PRICING_HELP = `amazon-sp-axi pricing - Product Pricing API (v0 and 2022-05-01)

subcommands:
  pricing competitive [--asins <csv>] [--skus <csv>] [--item-type <Asin|Sku>]
  pricing list [--asins <csv>] [--skus <csv>] [--item-type <Asin|Sku>] [--condition <c>]
  pricing item-offers <asin> [--condition <New|Used|...>]
  pricing sku-offers <sku> [--condition <New|Used|...>]
  pricing featured-batch --body <json> --confirm
  pricing competitive-summary --body <json> --confirm

examples:
  amazon-sp-axi pricing competitive --asins B08N5WRWNW
  amazon-sp-axi pricing item-offers B08N5WRWNW --condition New`;
export async function pricingCommand(args, ctx) {
    if (args.length === 0)
        return PRICING_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "competitive" || sub === "list") {
        const parsed = parseArgs(rest, { valueFlags: ["asins", "skus", "item-type", "condition"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const asins = getStringFlag(parsed.flags, "asins");
        const skus = getStringFlag(parsed.flags, "skus");
        const itemType = getStringFlag(parsed.flags, "item-type") ?? (skus && !asins ? "Sku" : "Asin");
        const opId = sub === "competitive" ? "getCompetitivePricing" : "getPricing";
        const raw = await callSchemaOp(ctx, parsed, "productPricingV0", opId, {
            queryParams: {
                MarketplaceId: marketplaceId,
                ItemType: itemType,
                Asins: asins,
                Skus: skus,
                ItemCondition: getStringFlag(parsed.flags, "condition"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "item-offers") {
        const parsed = parseArgs(rest, { valueFlags: ["condition"] });
        const asin = requirePositional(parsed.positionals[0], "asin");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "productPricingV0", "getItemOffers", {
            pathParams: { Asin: asin },
            queryParams: {
                MarketplaceId: marketplaceId,
                ItemCondition: getStringFlag(parsed.flags, "condition") ?? "New",
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "sku-offers") {
        const parsed = parseArgs(rest, { valueFlags: ["condition"] });
        const sku = requirePositional(parsed.positionals[0], "sku");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "productPricingV0", "getListingOffers", {
            pathParams: { SellerSKU: sku },
            queryParams: {
                MarketplaceId: marketplaceId,
                ItemCondition: getStringFlag(parsed.flags, "condition") ?? "New",
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "featured-batch" || sub === "competitive-summary") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const opId = sub === "featured-batch"
            ? "getFeaturedOfferExpectedPriceBatch"
            : "getCompetitiveSummary";
        const raw = await callSchemaOp(ctx, parsed, "productPricing_2022-05-01", opId, { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("pricing", sub, [
        "competitive", "list", "item-offers", "sku-offers", "featured-batch", "competitive-summary",
    ]);
}
