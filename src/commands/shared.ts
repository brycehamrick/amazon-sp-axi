import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import type { ParsedArgs } from "../lib/args.js";
import type { SpApiRequestOptions } from "../api/client.js";
import { findOperation, validateAndBuildOperationRequest } from "../lib/spec.js";
import { requireConfirm } from "../lib/args.js";
import { rawJson, type AxiRenderable, type AxiRow } from "../lib/output.js";

export function baseRequestOpts(parsed: ParsedArgs): Pick<SpApiRequestOptions, "envMode" | "region" | "endpoint" | "marketplaceId"> {
  return {
    envMode: parsed.envMode,
    region: parsed.region,
    endpoint: parsed.endpoint,
    marketplaceId: parsed.marketplaceId,
  };
}

export function requireSellerId(ctx: CommandContext, parsed: ParsedArgs): string {
  const sellerId = ctx.client.sellerId(parsed.sellerId);
  if (!sellerId) {
    throw new AxiError(
      "Missing seller ID. Pass --seller <sellerId> or set AMAZON_SELLER_ID.", "VALIDATION_ERROR",
    );
  }
  return sellerId;
}

export function asRecord(value: unknown): AxiRow {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as AxiRow)
    : {};
}

export function asArray(value: unknown): AxiRow[] {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

export function unknownSubcommand(command: string, sub: string, valid: readonly string[]): AxiError {
  return new AxiError(
    `Unknown ${command} subcommand "${sub}". Valid: ${valid.join(", ")}.`, "VALIDATION_ERROR",
  );
}

/**
 * Helper to invoke a schema-registered SP-API operation from a domain command.
 * Performs local schema validation BEFORE credentials/network, and enforces
 * `--confirm` on mutations.
 */
export async function callSchemaOp(
  ctx: CommandContext,
  parsed: ParsedArgs,
  model: string,
  operationId: string,
  input: {
    pathParams?: Record<string, string>;
    queryParams?: Record<string, unknown>;
    body?: unknown;
    scope?: string;
    restrictedDataToken?: string;
    skipConfirm?: boolean;
  } = {},
): Promise<unknown> {
  const op = findOperation(model, operationId);
  if (!op) {
    throw new AxiError(`Operation ${model}.${operationId} not found in bundled SP-API spec.`, "NOT_FOUND");
  }
  if (op.mutation && !input.skipConfirm) {
    requireConfirm(parsed.confirm, `${op.model}.${op.operationId} (${op.method} ${op.path})`);
  }
  const { resolvedPath, query } = validateAndBuildOperationRequest(op, {
    pathParams: input.pathParams ?? {},
    queryParams: input.queryParams ?? {},
    body: input.body,
  });
  return ctx.client.request({
    method: op.method,
    path: resolvedPath,
    query,
    body: input.body,
    scope: input.scope,
    restrictedDataToken: input.restrictedDataToken,
    ...baseRequestOpts(parsed),
  });
}

export function finishResponse(
  raw: unknown,
  parsed: ParsedArgs,
  format: (data: AxiRow) => AxiRenderable,
): AxiRenderable {
  if (parsed.json) return rawJson(raw);
  return format(asRecord(raw));
}
