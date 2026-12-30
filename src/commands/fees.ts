import type { CommandContext } from "../context.js";
import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
import type { AxiRenderable } from "../lib/output.js";

export const FEES_HELP = `amazon-sp-axi fees - Product Fees API (v0)

subcommands:
  fees estimate-asin <asin> --body <json> --confirm
  fees estimate-sku <sku> --body <json> --confirm
  fees batch --body <json> --confirm

examples:
  amazon-sp-axi fees estimate-asin B08N5WRWNW --body '{"FeesEstimateRequest":{"MarketplaceId":"ATVPDKIKX0DER","PriceToEstimateFees":{"ListingPrice":{"CurrencyCode":"USD","Amount":19.99}},"Identifier":"req-1"}}' --confirm`;

export async function feesCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return FEES_HELP;
  const sub = args[0]!;
  const rest = args.slice(1);

  if (sub === "estimate-asin") {
    const parsed = parseArgs(rest, { valueFlags: ["body"] });
    const asin = requirePositional(parsed.positionals[0], "asin");
    const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
    const raw = await callSchemaOp(ctx, parsed, "productFeesV0", "getMyFeesEstimateForASIN", {
      pathParams: { Asin: asin },
      body,
    });
    return finishResponse(raw, parsed, (d) => d);
  }

  if (sub === "estimate-sku") {
    const parsed = parseArgs(rest, { valueFlags: ["body"] });
    const sku = requirePositional(parsed.positionals[0], "sku");
    const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
    const raw = await callSchemaOp(ctx, parsed, "productFeesV0", "getMyFeesEstimateForSKU", {
      pathParams: { SellerSKU: sku },
      body,
    });
    return finishResponse(raw, parsed, (d) => d);
  }

  if (sub === "batch") {
    const parsed = parseArgs(rest, { valueFlags: ["body"] });
    const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
    const raw = await callSchemaOp(ctx, parsed, "productFeesV0", "getMyFeesEstimates", { body });
    return finishResponse(raw, parsed, (d) => d);
  }

  throw unknownSubcommand("fees", sub, ["estimate-asin", "estimate-sku", "batch"]);
}
