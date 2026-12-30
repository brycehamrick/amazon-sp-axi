import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const DATA_KIOSK_HELP = `amazon-sp-axi data-kiosk - Data Kiosk GraphQL Analytics API (2023-11-15)

subcommands:
  data-kiosk queries [--statuses <csv>] [--page-size <n>] [--pagination-token <t>]
  data-kiosk create --body <json> --confirm
  data-kiosk get <queryId>
  data-kiosk cancel <queryId> --confirm
  data-kiosk document <documentId>`;
export async function dataKioskCommand(args, ctx) {
    if (args.length === 0)
        return DATA_KIOSK_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "queries") {
        const parsed = parseArgs(rest, { valueFlags: ["statuses", "page-size", "pagination-token"] });
        const raw = await callSchemaOp(ctx, parsed, "dataKiosk_2023-11-15", "getQueries", {
            queryParams: {
                processingStatuses: getStringFlag(parsed.flags, "statuses"),
                pageSize: parseIntFlag(getStringFlag(parsed.flags, "page-size"), "page-size", { min: 1, max: 100 }),
                paginationToken: getStringFlag(parsed.flags, "pagination-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "create") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "dataKiosk_2023-11-15", "createQuery", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "get") {
        const parsed = parseArgs(rest);
        const queryId = requirePositional(parsed.positionals[0], "queryId");
        const raw = await callSchemaOp(ctx, parsed, "dataKiosk_2023-11-15", "getQuery", {
            pathParams: { queryId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "cancel") {
        const parsed = parseArgs(rest);
        const queryId = requirePositional(parsed.positionals[0], "queryId");
        const raw = await callSchemaOp(ctx, parsed, "dataKiosk_2023-11-15", "cancelQuery", {
            pathParams: { queryId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "document") {
        const parsed = parseArgs(rest);
        const documentId = requirePositional(parsed.positionals[0], "documentId");
        const raw = await callSchemaOp(ctx, parsed, "dataKiosk_2023-11-15", "getDocument", {
            pathParams: { documentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("data-kiosk", sub, ["queries", "create", "get", "cancel", "document"]);
}
