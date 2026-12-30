import { parseArgs } from "../lib/args.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { asArray, asRecord, callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
export const SELLERS_HELP = `amazon-sp-axi sellers - Sellers API (v1)

subcommands:
  sellers participations    list marketplace participations for the authenticated seller
  sellers account           get seller account information

examples:
  amazon-sp-axi sellers participations
  amazon-sp-axi sellers account --json`;
export async function sellersCommand(args, ctx) {
    if (args.length === 0)
        return SELLERS_HELP;
    const sub = args[0];
    const parsed = parseArgs(args.slice(1));
    if (sub === "participations") {
        const raw = await callSchemaOp(ctx, parsed, "sellers", "getMarketplaceParticipations");
        return finishResponse(raw, parsed, (data) => {
            const items = asArray(data.payload);
            if (items.length === 0) {
                return formatEmpty("No marketplace participations returned.", ["amazon-sp-axi marketplaces"]);
            }
            const rows = items.map((entry) => {
                const m = asRecord(entry.marketplace);
                const p = asRecord(entry.participation);
                return {
                    marketplace_id: m.id,
                    country: m.countryCode,
                    name: m.name,
                    currency: m.defaultCurrencyCode,
                    domain: m.domainName,
                    participating: p.isParticipating,
                    suspended: p.hasSuspendedListings,
                };
            });
            return {
                count: rows.length,
                participations: stableRows(rows, ["marketplace_id", "country", "name", "currency", "domain", "participating", "suspended"]),
                help: [`amazon-sp-axi orders list --marketplace ${String(rows[0].marketplace_id ?? "")} --created-after 2026-01-01T00:00:00Z`],
            };
        });
    }
    if (sub === "account") {
        const raw = await callSchemaOp(ctx, parsed, "sellers", "getAccount");
        return finishResponse(raw, parsed, (data) => asRecord(data.payload ?? data));
    }
    throw unknownSubcommand("sellers", sub, ["participations", "account"]);
}
