import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const APLUS_HELP = `amazon-sp-axi aplus - A+ Content Management API (2020-11-01)

subcommands:
  aplus search [--page-token <t>]
  aplus get <contentReferenceKey> [--included <csv>]
  aplus create --body <json> --confirm
  aplus update <contentReferenceKey> --body <json> --confirm
  aplus validate --body <json> --confirm
  aplus asin-relations <contentReferenceKey> [--page-token <t>]
  aplus publish <contentReferenceKey> --confirm`;
export async function aplusCommand(args, ctx) {
    if (args.length === 0)
        return APLUS_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "search") {
        const parsed = parseArgs(rest, { valueFlags: ["page-token"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "searchContentDocuments", {
            queryParams: { marketplaceId, pageToken: getStringFlag(parsed.flags, "page-token") },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "get") {
        const parsed = parseArgs(rest, { valueFlags: ["included"] });
        const contentReferenceKey = requirePositional(parsed.positionals[0], "contentReferenceKey");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "getContentDocument", {
            pathParams: { contentReferenceKey },
            queryParams: {
                marketplaceId,
                includedDataSet: getStringFlag(parsed.flags, "included") ?? "CONTENTS",
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "createContentDocument", {
            queryParams: { marketplaceId },
            body,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "update") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const contentReferenceKey = requirePositional(parsed.positionals[0], "contentReferenceKey");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "updateContentDocument", {
            pathParams: { contentReferenceKey },
            queryParams: { marketplaceId },
            body,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "validate") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "validateContentDocumentAsinRelations", {
            queryParams: { marketplaceId },
            body,
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "asin-relations") {
        const parsed = parseArgs(rest, { valueFlags: ["page-token"] });
        const contentReferenceKey = requirePositional(parsed.positionals[0], "contentReferenceKey");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "listContentDocumentAsinRelations", {
            pathParams: { contentReferenceKey },
            queryParams: { marketplaceId, pageToken: getStringFlag(parsed.flags, "page-token") },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "publish") {
        const parsed = parseArgs(rest);
        const contentReferenceKey = requirePositional(parsed.positionals[0], "contentReferenceKey");
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "aplusContent_2020-11-01", "postContentDocumentApprovalSubmission", {
            pathParams: { contentReferenceKey },
            queryParams: { marketplaceId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("aplus", sub, ["search", "get", "create", "update", "validate", "asin-relations", "publish"]);
}
