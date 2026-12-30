import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const AWD_HELP = `amazon-sp-axi awd - Amazon Warehousing and Distribution API (2024-05-09)

subcommands:
  awd inventory [--sku <sku>] [--details] [--max-results <n>] [--next-token <t>]
  awd shipments [--max-results <n>] [--next-token <t>]
  awd shipment <shipmentId>
  awd orders [--max-results <n>] [--next-token <t>]
  awd order <orderId>

All 21 AWD operations are available via \`amazon-sp-axi op awd_2024-05-09 <operationId>\`.`;
export async function awdCommand(args, ctx) {
    if (args.length === 0)
        return AWD_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "inventory") {
        const parsed = parseArgs(rest, { booleanFlags: ["details"], valueFlags: ["sku", "max-results", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "awd_2024-05-09", "listInventory", {
            queryParams: {
                sku: getStringFlag(parsed.flags, "sku"),
                details: parsed.flags.details ? "SHOW" : undefined,
                maxResults: parseIntFlag(getStringFlag(parsed.flags, "max-results"), "max-results", { min: 1, max: 200 }),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "shipments") {
        const parsed = parseArgs(rest, { valueFlags: ["max-results", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "awd_2024-05-09", "listInboundShipments", {
            queryParams: {
                maxResults: parseIntFlag(getStringFlag(parsed.flags, "max-results"), "max-results", { min: 1, max: 200 }),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "shipment") {
        const parsed = parseArgs(rest);
        const shipmentId = requirePositional(parsed.positionals[0], "shipmentId");
        const raw = await callSchemaOp(ctx, parsed, "awd_2024-05-09", "getInboundShipment", {
            pathParams: { shipmentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "orders") {
        const parsed = parseArgs(rest, { valueFlags: ["max-results", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "awd_2024-05-09", "listReplenishmentOrders", {
            queryParams: {
                maxResults: parseIntFlag(getStringFlag(parsed.flags, "max-results"), "max-results", { min: 1, max: 200 }),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "order") {
        const parsed = parseArgs(rest);
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const raw = await callSchemaOp(ctx, parsed, "awd_2024-05-09", "getReplenishmentOrder", {
            pathParams: { orderId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("awd", sub, ["inventory", "shipments", "shipment", "orders", "order"]);
}
