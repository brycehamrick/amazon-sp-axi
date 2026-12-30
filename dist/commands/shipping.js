import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const SHIPPING_HELP = `amazon-sp-axi shipping - Shipping (v1/v2), Merchant Fulfillment, Easy Ship & Tracking APIs

subcommands:
  shipping rates --body <json> --confirm          getRates (shippingV2)
  shipping purchase --body <json> --confirm       purchaseShipment (shippingV2)
  shipping track <trackingId> <carrierId>         getTracking (shippingV2)
  shipping cancel <shipmentId> --confirm          cancelShipment (shippingV2)
  shipping mfn-get <shipmentId>                   getShipment (merchantFulfillmentV0)
  shipping mfn-offers --body <json> --confirm     getEligibleShipmentServices
  shipping easy-ship-list --query <json>          listHandoverSlots (easyShip_2022-03-23)

All shipping, merchantFulfillment, easyShip, and tracking operations are also available via \`amazon-sp-axi op\`.`;
export async function shippingCommand(args, ctx) {
    if (args.length === 0)
        return SHIPPING_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "rates") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "shippingV2", "getRates", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "purchase") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "shippingV2", "purchaseShipment", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "track") {
        const parsed = parseArgs(rest);
        const trackingId = requirePositional(parsed.positionals[0], "trackingId");
        const carrierId = requirePositional(parsed.positionals[1], "carrierId");
        const raw = await callSchemaOp(ctx, parsed, "shippingV2", "getTracking", {
            queryParams: { trackingId, carrierId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "cancel") {
        const parsed = parseArgs(rest);
        const shipmentId = requirePositional(parsed.positionals[0], "shipmentId");
        const raw = await callSchemaOp(ctx, parsed, "shippingV2", "cancelShipment", {
            pathParams: { shipmentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "mfn-get") {
        const parsed = parseArgs(rest);
        const shipmentId = requirePositional(parsed.positionals[0], "shipmentId");
        const raw = await callSchemaOp(ctx, parsed, "merchantFulfillmentV0", "getShipment", {
            pathParams: { shipmentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "mfn-offers") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "merchantFulfillmentV0", "getEligibleShipmentServices", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "easy-ship-list") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "easyShip_2022-03-23", "listHandoverSlots", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("shipping", sub, [
        "rates", "purchase", "track", "cancel", "mfn-get", "mfn-offers", "easy-ship-list",
    ]);
}
