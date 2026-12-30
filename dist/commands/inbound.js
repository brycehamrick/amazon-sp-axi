import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const INBOUND_HELP = `amazon-sp-axi inbound - Fulfillment Inbound API (2024-03-20 & v0)

subcommands:
  inbound plans [--status <ACTIVE|VOIDED|SHIPPED>] [--page-size <n>] [--pagination-token <t>]
  inbound plan <inboundPlanId>
  inbound create-plan --body <json> --confirm
  inbound shipment <inboundPlanId> <shipmentId>
  inbound shipments-v0 [--status <csv>] [--next-token <t>]
  inbound op <operationId> [--param k=v] [--body <json>] [--confirm]

All 45 fulfillmentInbound_2024-03-20 and 6 fulfillmentInboundV0 operations are accessible via \`inbound op\` or \`amazon-sp-axi op\`.`;
export async function inboundCommand(args, ctx) {
    if (args.length === 0)
        return INBOUND_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "plans") {
        const parsed = parseArgs(rest, { valueFlags: ["status", "page-size", "pagination-token"] });
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentInbound_2024-03-20", "listInboundPlans", {
            queryParams: {
                status: getStringFlag(parsed.flags, "status"),
                pageSize: parseIntFlag(getStringFlag(parsed.flags, "page-size"), "page-size", { min: 1, max: 30 }),
                paginationToken: getStringFlag(parsed.flags, "pagination-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "plan") {
        const parsed = parseArgs(rest);
        const inboundPlanId = requirePositional(parsed.positionals[0], "inboundPlanId");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentInbound_2024-03-20", "getInboundPlan", {
            pathParams: { inboundPlanId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create-plan") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentInbound_2024-03-20", "createInboundPlan", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "shipment") {
        const parsed = parseArgs(rest);
        const inboundPlanId = requirePositional(parsed.positionals[0], "inboundPlanId");
        const shipmentId = requirePositional(parsed.positionals[1], "shipmentId");
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentInbound_2024-03-20", "getShipment", {
            pathParams: { inboundPlanId, shipmentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "shipments-v0") {
        const parsed = parseArgs(rest, { valueFlags: ["status", "next-token"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "fulfillmentInboundV0", "getShipments", {
            queryParams: {
                MarketplaceId: marketplaceId,
                QueryType: "SHIPMENT",
                ShipmentStatusList: getStringFlag(parsed.flags, "status"),
                NextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("inbound", sub, ["plans", "plan", "create-plan", "shipment", "shipments-v0"]);
}
