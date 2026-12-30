import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const OUTBOUND_HELP = `amazon-sp-axi outbound - Fulfillment Outbound / MCF API (2020-07-01 & 2026-07-04)

subcommands:
  outbound list [--query-start <iso>] [--next-token <t>]
  outbound get <sellerFulfillmentOrderId>
  outbound create --body <json> --confirm
  outbound cancel <sellerFulfillmentOrderId> --confirm
  outbound tracking <packageNumber>
  outbound preview --body <json> --confirm

All 23 fulfillmentOutbound operations are also available via \`amazon-sp-axi op fulfillmentOutbound_2020-07-01 <opId>\` or \`fulfillmentOutbound_2026-07-04\`.`;
export async function outboundCommand(args, ctx) {
    if (args.length === 0)
        return OUTBOUND_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "list") {
        const parsed = parseArgs(rest, { valueFlags: ["query-start", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentOutbound_2020-07-01", "listAllFulfillmentOrders", {
            queryParams: {
                queryStartDate: getStringFlag(parsed.flags, "query-start"),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "get") {
        const parsed = parseArgs(rest);
        const sellerFulfillmentOrderId = requirePositional(parsed.positionals[0], "sellerFulfillmentOrderId");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentOutbound_2020-07-01", "getFulfillmentOrder", {
            pathParams: { sellerFulfillmentOrderId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentOutbound_2020-07-01", "createFulfillmentOrder", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "cancel") {
        const parsed = parseArgs(rest);
        const sellerFulfillmentOrderId = requirePositional(parsed.positionals[0], "sellerFulfillmentOrderId");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentOutbound_2020-07-01", "cancelFulfillmentOrder", {
            pathParams: { sellerFulfillmentOrderId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "tracking") {
        const parsed = parseArgs(rest);
        const packageNumber = requirePositional(parsed.positionals[0], "packageNumber");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentOutbound_2020-07-01", "getPackageTrackingDetails", {
            queryParams: { packageNumber },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "preview") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentOutbound_2020-07-01", "getFulfillmentPreview", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("outbound", sub, ["list", "get", "create", "cancel", "tracking", "preview"]);
}
