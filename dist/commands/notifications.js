import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
const GRANTLESS_SCOPE = "sellingpartnerapi::notifications";
export const NOTIFICATIONS_HELP = `amazon-sp-axi notifications - Notifications API (v1)

subcommands:
  notifications destinations
  notifications create-destination --body <json> --confirm
  notifications get-destination <destinationId>
  notifications delete-destination <destinationId> --confirm
  notifications subscription <notificationType>
  notifications create-subscription <notificationType> --body <json> --confirm
  notifications delete-subscription <notificationType> <subscriptionId> --confirm`;
export async function notificationsCommand(args, ctx) {
    if (args.length === 0)
        return NOTIFICATIONS_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "destinations") {
        const parsed = parseArgs(rest);
        const raw = await callSchemaOp(ctx, parsed, "notifications", "getDestinations", { scope: GRANTLESS_SCOPE });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create-destination") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "notifications", "createDestination", { body, scope: GRANTLESS_SCOPE });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "get-destination") {
        const parsed = parseArgs(rest);
        const destinationId = requirePositional(parsed.positionals[0], "destinationId");
        const raw = await callSchemaOp(ctx, parsed, "notifications", "getDestination", {
            pathParams: { destinationId },
            scope: GRANTLESS_SCOPE,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "delete-destination") {
        const parsed = parseArgs(rest);
        const destinationId = requirePositional(parsed.positionals[0], "destinationId");
        const raw = await callSchemaOp(ctx, parsed, "notifications", "deleteDestination", {
            pathParams: { destinationId },
            scope: GRANTLESS_SCOPE,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "subscription") {
        const parsed = parseArgs(rest, { valueFlags: ["payload-version"] });
        const notificationType = requirePositional(parsed.positionals[0], "notificationType");
        const raw = await callSchemaOp(ctx, parsed, "notifications", "getSubscription", {
            pathParams: { notificationType },
            queryParams: { payloadVersion: getStringFlag(parsed.flags, "payload-version") },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create-subscription") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const notificationType = requirePositional(parsed.positionals[0], "notificationType");
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "notifications", "createSubscription", {
            pathParams: { notificationType },
            body,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "delete-subscription") {
        const parsed = parseArgs(rest);
        const notificationType = requirePositional(parsed.positionals[0], "notificationType");
        const subscriptionId = requirePositional(parsed.positionals[1], "subscriptionId");
        const raw = await callSchemaOp(ctx, parsed, "notifications", "deleteSubscriptionById", {
            pathParams: { notificationType, subscriptionId },
            scope: GRANTLESS_SCOPE,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("notifications", sub, [
        "destinations", "create-destination", "get-destination", "delete-destination",
        "subscription", "create-subscription", "delete-subscription",
    ]);
}
