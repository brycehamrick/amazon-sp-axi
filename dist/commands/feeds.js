import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const FEEDS_HELP = `amazon-sp-axi feeds - Feeds API (2021-06-30)

subcommands:
  feeds list [--types <csv>] [--statuses <csv>] [--page-size <n>] [--next-token <t>]
  feeds create --body <json> --confirm
  feeds get <feedId>
  feeds cancel <feedId> --confirm
  feeds document <feedDocumentId>
  feeds create-document --content-type <type> --confirm

examples:
  amazon-sp-axi feeds list --page-size 10
  amazon-sp-axi feeds get 1234567890`;
export async function feedsCommand(args, ctx) {
    if (args.length === 0)
        return FEEDS_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "list") {
        const parsed = parseArgs(rest, { valueFlags: ["types", "statuses", "page-size", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "feeds_2021-06-30", "getFeeds", {
            queryParams: {
                feedTypes: getStringFlag(parsed.flags, "types"),
                processingStatuses: getStringFlag(parsed.flags, "statuses"),
                pageSize: parseIntFlag(getStringFlag(parsed.flags, "page-size"), "page-size", { min: 1, max: 100 }),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const feeds = asArray(data.feeds);
            if (feeds.length === 0) {
                return formatEmpty("No feeds found.", ["amazon-sp-axi feeds create-document --content-type text/xml --confirm"]);
            }
            const rows = feeds.map((f) => ({
                feed_id: f.feedId,
                type: f.feedType,
                status: f.processingStatus,
                created: f.createdTime,
                result_document_id: f.resultFeedDocumentId ?? null,
            }));
            return {
                count: rows.length,
                next_token: data.nextToken ?? null,
                feeds: stableRows(rows, ["feed_id", "type", "status", "created", "result_document_id"]),
            };
        });
    }
    if (sub === "create") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "feeds_2021-06-30", "createFeed", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "get") {
        const parsed = parseArgs(rest);
        const feedId = requirePositional(parsed.positionals[0], "feedId");
        const raw = await callSchemaOp(ctx, parsed, "feeds_2021-06-30", "getFeed", {
            pathParams: { feedId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "cancel") {
        const parsed = parseArgs(rest);
        const feedId = requirePositional(parsed.positionals[0], "feedId");
        const raw = await callSchemaOp(ctx, parsed, "feeds_2021-06-30", "cancelFeed", {
            pathParams: { feedId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "document") {
        const parsed = parseArgs(rest);
        const feedDocumentId = requirePositional(parsed.positionals[0], "feedDocumentId");
        const raw = await callSchemaOp(ctx, parsed, "feeds_2021-06-30", "getFeedDocument", {
            pathParams: { feedDocumentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create-document") {
        const parsed = parseArgs(rest, { valueFlags: ["content-type"] });
        const contentType = requirePositional(getStringFlag(parsed.flags, "content-type"), "content-type");
        const raw = await callSchemaOp(ctx, parsed, "feeds_2021-06-30", "createFeedDocument", {
            body: { contentType },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("feeds", sub, ["list", "create", "get", "cancel", "document", "create-document"]);
}
