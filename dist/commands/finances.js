import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseIntFlag, parseJsonInput, requirePositional } from "../lib/coerce.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const FINANCES_HELP = `amazon-sp-axi finances - Finances (v0 & 2024-06-19), Transfers & Remittance APIs

subcommands:
  finances groups [--started-after <iso>] [--started-before <iso>] [--max <n>] [--next-token <t>]
  finances events [--posted-after <iso>] [--posted-before <iso>] [--max <n>] [--next-token <t>]
  finances events-by-group <groupId> [--max <n>] [--next-token <t>]
  finances events-by-order <orderId> [--max <n>] [--next-token <t>]
  finances transactions [--posted-after <iso>] [--posted-before <iso>] [--next-token <t>]
  finances transfers --body <json> --confirm
  finances payment-methods [--marketplace <id>]
  finances remittance [--query <json>]

examples:
  amazon-sp-axi finances groups --started-after 2026-01-01T00:00:00Z
  amazon-sp-axi finances events-by-order 111-2222222-3333333
  amazon-sp-axi finances transactions --posted-after 2026-01-01T00:00:00Z`;
export async function financesCommand(args, ctx) {
    if (args.length === 0)
        return FINANCES_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "groups") {
        const parsed = parseArgs(rest, { valueFlags: ["started-after", "started-before", "max", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "financesV0", "listFinancialEventGroups", {
            queryParams: {
                FinancialEventGroupStartedAfter: getStringFlag(parsed.flags, "started-after"),
                FinancialEventGroupStartedBefore: getStringFlag(parsed.flags, "started-before"),
                MaxResultsPerPage: parseIntFlag(getStringFlag(parsed.flags, "max"), "max", { min: 1, max: 100 }),
                NextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (data) => {
            const payload = asRecord(data.payload);
            const groups = asArray(payload.FinancialEventGroupList);
            if (groups.length === 0) {
                return formatEmpty("No financial event groups found.", ["amazon-sp-axi finances groups --started-after 2025-01-01T00:00:00Z"]);
            }
            return {
                count: groups.length,
                next_token: payload.NextToken ?? null,
                groups: stableRows(groups.map((g) => ({
                    group_id: g.FinancialEventGroupId,
                    status: g.ProcessingStatus,
                    start: g.FinancialEventGroupStart,
                    end: g.FinancialEventGroupEnd,
                    fund_status: g.FundTransferStatus,
                    original_total: asRecord(g.OriginalTotal).CurrencyAmount ?? null,
                    currency: asRecord(g.OriginalTotal).CurrencyCode ?? null,
                })), ["group_id", "status", "start", "end", "fund_status", "original_total", "currency"]),
            };
        });
    }
    if (sub === "events") {
        const parsed = parseArgs(rest, { valueFlags: ["posted-after", "posted-before", "max", "next-token"] });
        const raw = await callSchemaOp(ctx, parsed, "financesV0", "listFinancialEvents", {
            queryParams: {
                PostedAfter: getStringFlag(parsed.flags, "posted-after"),
                PostedBefore: getStringFlag(parsed.flags, "posted-before"),
                MaxResultsPerPage: parseIntFlag(getStringFlag(parsed.flags, "max"), "max", { min: 1, max: 100 }),
                NextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "events-by-group") {
        const parsed = parseArgs(rest, { valueFlags: ["max", "next-token"] });
        const eventGroupId = requirePositional(parsed.positionals[0], "groupId");
        const raw = await callSchemaOp(ctx, parsed, "financesV0", "listFinancialEventsByGroupId", {
            pathParams: { eventGroupId },
            queryParams: {
                MaxResultsPerPage: parseIntFlag(getStringFlag(parsed.flags, "max"), "max", { min: 1, max: 100 }),
                NextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "events-by-order") {
        const parsed = parseArgs(rest, { valueFlags: ["max", "next-token"] });
        const orderId = requirePositional(parsed.positionals[0], "orderId");
        const raw = await callSchemaOp(ctx, parsed, "financesV0", "listFinancialEventsByOrderId", {
            pathParams: { orderId },
            queryParams: {
                MaxResultsPerPage: parseIntFlag(getStringFlag(parsed.flags, "max"), "max", { min: 1, max: 100 }),
                NextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "transactions") {
        const parsed = parseArgs(rest, { valueFlags: ["posted-after", "posted-before", "next-token", "related-id", "related-type"] });
        const raw = await callSchemaOp(ctx, parsed, "finances_2024-06-19", "listTransactions", {
            queryParams: {
                postedAfter: getStringFlag(parsed.flags, "posted-after"),
                postedBefore: getStringFlag(parsed.flags, "posted-before"),
                marketplaceId: parsed.marketplaceId,
                relatedIdentifierName: getStringFlag(parsed.flags, "related-type"),
                relatedIdentifierValue: getStringFlag(parsed.flags, "related-id"),
                nextToken: getStringFlag(parsed.flags, "next-token"),
            },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "transfers") {
        const parsed = parseArgs(rest, { valueFlags: ["body"] });
        const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
        const raw = await callSchemaOp(ctx, parsed, "transfers_2024-06-01", "initiatePayout", { body });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "payment-methods") {
        const parsed = parseArgs(rest);
        const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
        const raw = await callSchemaOp(ctx, parsed, "transfers_2024-06-01", "getPaymentMethods", {
            queryParams: { marketplaceId },
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    if (sub === "remittance") {
        const parsed = parseArgs(rest, { valueFlags: ["query"] });
        const query = parseJsonInput(getStringFlag(parsed.flags, "query"), "--query");
        const raw = await callSchemaOp(ctx, parsed, "financeRemittance-2026-03-17", "getRemittances", {
            queryParams: (query && typeof query === "object" && !Array.isArray(query)) ? query : {},
        });
        return finishResponse(raw, parsed, (d) => d);
    }
    throw unknownSubcommand("finances", sub, [
        "groups", "events", "events-by-group", "events-by-order",
        "transactions", "transfers", "payment-methods", "remittance",
    ]);
}
