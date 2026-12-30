import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { getStringFlag, parseArgs, requireConfirm } from "../lib/args.js";
import { parseJsonInput, readJsonFile, requirePositional } from "../lib/coerce.js";
import { rawJson, type AxiRenderable } from "../lib/output.js";
import { baseRequestOpts } from "./shared.js";

const VALID_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

export const API_HELP = `amazon-sp-axi api - raw REST escape hatch for any SP-API path

usage:
  amazon-sp-axi api <get|post|put|patch|delete> <path> [flags]

flags:
  --query <json>         JSON object of query parameters
  --body <json>          JSON request body
  --body-file <path>     path to JSON request body file
  --rdt-token <token>    Restricted Data Token header override
  --scope <scope>        grantless LWA scope
  --confirm              required for POST/PUT/PATCH/DELETE

examples:
  amazon-sp-axi api get /sellers/v1/marketplaceParticipations
  amazon-sp-axi api get /orders/v0/orders --query '{"MarketplaceIds":"ATVPDKIKX0DER","CreatedAfter":"2026-01-01T00:00:00Z"}'`;

export async function apiCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return API_HELP;
  const parsed = parseArgs(args, {
    valueFlags: ["query", "body", "body-file", "rdt-token", "scope"],
  });
  const method = requirePositional(parsed.positionals[0], "method").toUpperCase();
  if (!VALID_METHODS.has(method)) {
    throw new AxiError(`HTTP method must be one of: ${[...VALID_METHODS].join(", ")}.`, "VALIDATION_ERROR");
  }
  const path = requirePositional(parsed.positionals[1], "path");
  if (!path.startsWith("/")) {
    throw new AxiError(`Path must start with "/" (got "${path}").`, "VALIDATION_ERROR");
  }

  const queryRaw = parseJsonInput(getStringFlag(parsed.flags, "query"), "--query");
  if (queryRaw !== undefined && (typeof queryRaw !== "object" || queryRaw === null || Array.isArray(queryRaw))) {
    throw new AxiError("--query must be a JSON object.", "VALIDATION_ERROR");
  }

  const bodyStr = getStringFlag(parsed.flags, "body");
  const bodyFile = getStringFlag(parsed.flags, "body-file");
  if (bodyStr !== undefined && bodyFile !== undefined) {
    throw new AxiError("Pass either --body or --body-file, not both.", "VALIDATION_ERROR");
  }
  const body = bodyStr !== undefined
    ? parseJsonInput(bodyStr, "--body")
    : bodyFile !== undefined
      ? readJsonFile(bodyFile, "--body-file")
      : undefined;

  if (method !== "GET") {
    requireConfirm(parsed.confirm, `${method} ${path}`);
  }

  const res = await ctx.client.request({
    method,
    path,
    query: queryRaw as Record<string, unknown> | undefined,
    body,
    restrictedDataToken: getStringFlag(parsed.flags, "rdt-token"),
    scope: getStringFlag(parsed.flags, "scope"),
    ...baseRequestOpts(parsed),
  });

  return rawJson(res);
}
