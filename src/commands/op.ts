import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { getStringFlag, getStringListFlag, parseArgs, requireConfirm } from "../lib/args.js";
import { parseJsonInput, parseKeyValuePairs, readJsonFile, requirePositional } from "../lib/coerce.js";
import { findOperation, validateAndBuildOperationRequest } from "../lib/spec.js";
import { rawJson, type AxiRenderable } from "../lib/output.js";
import { baseRequestOpts } from "./shared.js";

export const OP_HELP = `amazon-sp-axi op - execute any of the 395 SP-API operations with local OpenAPI validation

usage:
  amazon-sp-axi op <model> <operationId> [flags]

flags:
  --param <key=value>        set a path or query parameter (repeatable)
  --query <json>             JSON object of query parameters
  --body <json>              JSON request body
  --body-file <path>         path to JSON request body file
  --rdt-token <token>        Restricted Data Token for PII operations
  --scope <scope>            grantless LWA scope (e.g. sellingpartnerapi::notifications)
  --confirm                  required for mutating operations (POST/PUT/PATCH/DELETE)
  --sandbox | --prod         override environment mode
  --marketplace <id>         override marketplace / region routing
  --region <na|eu|fe>        override region endpoint
  --json                     raw API response

examples:
  amazon-sp-axi op sellers getMarketplaceParticipations
  amazon-sp-axi op ordersV0 getOrders --param MarketplaceIds=ATVPDKIKX0DER --param CreatedAfter=2026-01-01T00:00:00Z
  amazon-sp-axi op listingsItems_2021-08-01 getListingsItem --param sellerId=AXXXXXXXXXXXXX --param sku=MY-SKU --param marketplaceIds=ATVPDKIKX0DER`;

export async function opCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return OP_HELP;
  const parsed = parseArgs(args, {
    valueFlags: ["param", "query", "body", "body-file", "rdt-token", "scope"],
  });
  const model = requirePositional(parsed.positionals[0], "model", "Run `amazon-sp-axi spec models` to list models.");
  const operationId = requirePositional(parsed.positionals[1], "operationId", `Run \`amazon-sp-axi spec ops ${model}\`.`);

  const op = findOperation(model, operationId);
  if (!op) {
    throw new AxiError(`Operation "${model}.${operationId}" not found. Run \`amazon-sp-axi spec search ${operationId}\`.`, "NOT_FOUND");
  }

  // Merge --param k=v and --query '{...}'
  const paramMap = parseKeyValuePairs(getStringListFlag(parsed.flags, "param"), "--param");
  const queryJson = parseJsonInput(getStringFlag(parsed.flags, "query"), "--query");
  const queryParams: Record<string, unknown> =
    queryJson && typeof queryJson === "object" && !Array.isArray(queryJson)
      ? { ...(queryJson as Record<string, unknown>) }
      : {};
  const pathParams: Record<string, string> = {};

  const pathParamNames = new Set(op.pathParams.map((p) => p.name));
  for (const [k, v] of Object.entries(paramMap)) {
    if (pathParamNames.has(k)) {
      pathParams[k] = v;
    } else {
      queryParams[k] = v;
    }
  }

  // Parse body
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

  // Validate locally BEFORE credentials or network
  const { resolvedPath, query } = validateAndBuildOperationRequest(op, {
    pathParams,
    queryParams,
    body,
  });

  if (op.mutation) {
    requireConfirm(parsed.confirm, `${op.model}.${op.operationId} (${op.method} ${op.path})`);
  }

  const res = await ctx.client.request({
    method: op.method,
    path: resolvedPath,
    query,
    body,
    restrictedDataToken: getStringFlag(parsed.flags, "rdt-token"),
    scope: getStringFlag(parsed.flags, "scope"),
    ...baseRequestOpts(parsed),
  });

  return rawJson(res);
}
