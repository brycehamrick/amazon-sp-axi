import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const REPORTS_HELP = `amazon-sp-axi reports - Reports API (2021-06-30)

subcommands:
  reports list [--types <csv>] [--statuses <csv>] [--page-size <n>] [--next-token <t>]
  reports create --type <reportType> [--start <iso>] [--end <iso>] [--body <json>] --confirm
  reports get <reportId>
  reports cancel <reportId> --confirm
  reports document <reportDocumentId>
  reports download <reportDocumentId> [--max-bytes <n>]
  reports schedules [--types <csv>]
  reports schedule-create --body <json> --confirm
  reports schedule-get <scheduleId>
  reports schedule-cancel <scheduleId> --confirm

examples:
  amazon-sp-axi reports list --types GET_FLAT_FILE_OPEN_LISTINGS_DATA
  amazon-sp-axi reports create --type GET_MERCHANT_LISTINGS_ALL_DATA --confirm
  amazon-sp-axi reports get 1234567890`;
export async function reportsCommand(args, ctx) {
    if (args.length === 0)
        return REPORTS_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "list") {
        const parsed = parseArgs(rest, { valueFlags: ["types", "statuses", "page-size", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "getReports", {
            queryParams: {
                reportTypes: getStringFlag(parsed.flags, "types"),
                processingStatuses: getStringFlag(parsed.flags, "statuses"),
                pageSize: parseIntFlag(getStringFlag(parsed.flags, "page-size"), "page-size", { min: 1, max: 100 }),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const reports = asArray(data.reports);
            if (reports.length === 0) {
                return formatEmpty("No reports found.", ["amazon-sp-axi reports create --type GET_MERCHANT_LISTINGS_ALL_DATA --confirm"]);
            }
            const rows = reports.map((r) => ({
                report_id: r.reportId,
                type: r.reportType,
                status: r.processingStatus,
                created: r.createdTime,
                document_id: r.reportDocumentId ?? null,
            }));
            return {
                count: rows.length,
                next_token: data.nextToken ?? null,
                reports: stableRows(rows, ["report_id", "type", "status", "created", "document_id"]),
                help: [`amazon-sp-axi reports get ${String(rows[0].report_id ?? "")}`],
            };
        });
    }
    if (sub === "create") {
        const parsed = parseArgs(rest, { valueFlags: ["type", "start", "end", "body"] });
        const bodyArg = getStringFlag(parsed.flags, "body");
        const body = bodyArg
            ? parseJsonInput(bodyArg, "--body")
            : {
                reportType: requirePositional(getStringFlag(parsed.flags, "type"), "type"),
                marketplaceIds: [ctx.client.marketplaceId(parsed.marketplaceId)],
                ...(getStringFlag(parsed.flags, "start") ? { dataStartTime: getStringFlag(parsed.flags, "start") } : {}),
                ...(getStringFlag(parsed.flags, "end") ? { dataEndTime: getStringFlag(parsed.flags, "end") } : {}),
            };
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "createReport", { body });
        return finishResponse(raw, parsed, (d) => ({
            ...d,
            help: d.reportId ? [`amazon-sp-axi reports get ${String(d.reportId)}`] : [],
        }));
    }
    if (sub === "get") {
        const parsed = parseArgs(rest);
        const reportId = requirePositional(parsed.positionals[0], "reportId");
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "getReport", {
            pathParams: { reportId },
        });
        return finishResponse(raw, parsed, (d) => ({
            ...d,
            help: d.reportDocumentId ? [`amazon-sp-axi reports document ${String(d.reportDocumentId)}`] : [],
        }));
    }
    if (sub === "cancel") {
        const parsed = parseArgs(rest);
        const reportId = requirePositional(parsed.positionals[0], "reportId");
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "cancelReport", {
            pathParams: { reportId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "document") {
        const parsed = parseArgs(rest);
        const reportDocumentId = requirePositional(parsed.positionals[0], "reportDocumentId");
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "getReportDocument", {
            pathParams: { reportDocumentId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "download") {
        const parsed = parseArgs(rest, { valueFlags: ["max-bytes"] });
        const reportDocumentId = requirePositional(parsed.positionals[0], "reportDocumentId");
        const doc = asRecord(await callSchemaOp(ctx, parsed, "reports_2021-06-30", "getReportDocument", {
            pathParams: { reportDocumentId },
        }));
        const url = typeof doc.url === "string" ? doc.url : undefined;
        if (!url) {
            return formatEmpty(`Report document ${reportDocumentId} did not include a download URL.`, [
                `amazon-sp-axi reports document ${reportDocumentId}`,
            ]);
        }
        const content = await ctx.client.downloadDocument(url);
        const maxBytes = parseIntFlag(getStringFlag(parsed.flags, "max-bytes"), "max-bytes", { min: 100 }) ?? 10000;
        const truncated = !parsed.full && content.length > maxBytes;
        return {
            report_document_id: reportDocumentId,
            compression: doc.compressionAlgorithm ?? null,
            bytes: content.length,
            truncated,
            content: truncated ? content.slice(0, maxBytes) : content,
        };
    }
    if (sub === "schedules") {
        const parsed = parseArgs(rest, { valueFlags: ["types"] });
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "getReportSchedules", {
            queryParams: { reportTypes: getStringFlag(parsed.flags, "types") },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "schedule-create") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "createReportSchedule", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "schedule-get") {
        const parsed = parseArgs(rest);
        const reportScheduleId = requirePositional(parsed.positionals[0], "scheduleId");
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "getReportSchedule", {
            pathParams: { reportScheduleId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "schedule-cancel") {
        const parsed = parseArgs(rest);
        const reportScheduleId = requirePositional(parsed.positionals[0], "scheduleId");
        const raw = await callSchemaOp(ctx, parsed, "reports_2021-06-30", "cancelReportSchedule", {
            pathParams: { reportScheduleId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("reports", sub, [
        "list", "create", "get", "cancel", "document", "download",
        "schedules", "schedule-create", "schedule-get", "schedule-cancel",
    ]);
}
