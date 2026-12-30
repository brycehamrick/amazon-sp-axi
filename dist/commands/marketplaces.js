import { parseArgs } from "../lib/args.js";
import { findMarketplace, SP_MARKETPLACES, SP_REGION_ENDPOINTS } from "../data/marketplaces.js";
import { formatEmpty, stableRows } from "../lib/output.js";
export const MARKETPLACES_HELP = `amazon-sp-axi marketplaces - static reference of Amazon SP-API marketplaces and regional endpoints

usage:
  amazon-sp-axi marketplaces [id|country|domain|region] [--json]

examples:
  amazon-sp-axi marketplaces
  amazon-sp-axi marketplaces US
  amazon-sp-axi marketplaces ATVPDKIKX0DER`;
export function marketplacesCommand(args, _ctx) {
    const parsed = parseArgs(args);
    const query = parsed.positionals[0]?.trim();
    if (query) {
        const exact = findMarketplace(query);
        if (exact) {
            const endpoints = SP_REGION_ENDPOINTS[exact.region];
            if (parsed.json)
                return { marketplace: exact, endpoints };
            return {
                ...exact,
                production_endpoint: endpoints.production,
                sandbox_endpoint: endpoints.sandbox,
                aws_region: endpoints.awsRegion,
                help: [`amazon-sp-axi sellers participations --marketplace ${exact.id}`],
            };
        }
        const lower = query.toLowerCase();
        const filtered = SP_MARKETPLACES.filter((m) => m.region === lower ||
            m.name.toLowerCase().includes(lower) ||
            m.domain.toLowerCase().includes(lower));
        if (filtered.length === 0) {
            return formatEmpty(`No SP-API marketplace matched "${query}".`, ["amazon-sp-axi marketplaces"]);
        }
        if (parsed.json)
            return { count: filtered.length, marketplaces: filtered };
        return {
            count: filtered.length,
            marketplaces: stableRows(filtered.map((m) => ({
                id: m.id,
                country: m.countryCode,
                name: m.name,
                region: m.region,
                currency: m.currency,
                domain: m.domain,
            })), ["id", "country", "name", "region", "currency", "domain"]),
        };
    }
    if (parsed.json) {
        return { count: SP_MARKETPLACES.length, marketplaces: SP_MARKETPLACES, endpoints: SP_REGION_ENDPOINTS };
    }
    return {
        count: SP_MARKETPLACES.length,
        endpoints: SP_REGION_ENDPOINTS,
        marketplaces: stableRows(SP_MARKETPLACES.map((m) => ({
            id: m.id,
            country: m.countryCode,
            name: m.name,
            region: m.region,
            currency: m.currency,
            domain: m.domain,
        })), ["id", "country", "name", "region", "currency", "domain"]),
        help: ["amazon-sp-axi marketplaces US", "amazon-sp-axi sellers participations"],
    };
}
