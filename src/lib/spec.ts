import { AxiError } from "axi-sdk-js";
import {
  SP_API_MODELS,
  SP_API_OPERATIONS,
  type SpApiModelMeta,
  type SpApiOperation,
} from "../data/operations.js";

export function listModels(opts?: { latestOnly?: boolean; filter?: string }): SpApiModelMeta[] {
  const q = opts?.filter?.trim().toLowerCase();
  return SP_API_MODELS.filter((m) => {
    if (opts?.latestOnly && !m.latestInDir) return false;
    if (!q) return true;
    return (
      m.model.toLowerCase().includes(q) ||
      m.dir.toLowerCase().includes(q) ||
      m.title.toLowerCase().includes(q)
    );
  });
}

export function findModel(modelOrDir: string): SpApiModelMeta | undefined {
  const q = modelOrDir.trim().toLowerCase();
  const exact = SP_API_MODELS.find((m) => m.model.toLowerCase() === q);
  if (exact) return exact;
  return SP_API_MODELS.find((m) => m.latestInDir && m.dir.toLowerCase() === q);
}

export function listOperationsForModel(modelOrDir: string): SpApiOperation[] {
  const meta = findModel(modelOrDir);
  if (!meta) return [];
  return SP_API_OPERATIONS.filter((op) => op.model === meta.model);
}

export function findOperation(modelOrDir: string, operationId: string): SpApiOperation | undefined {
  const meta = findModel(modelOrDir);
  if (!meta) return undefined;
  const q = operationId.trim().toLowerCase();
  return SP_API_OPERATIONS.find(
    (op) => op.model === meta.model && op.operationId.toLowerCase() === q,
  );
}

export function searchOperations(query: string): SpApiOperation[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return SP_API_OPERATIONS.filter(
    (op) =>
      op.operationId.toLowerCase().includes(q) ||
      op.path.toLowerCase().includes(q) ||
      op.model.toLowerCase().includes(q) ||
      op.dir.toLowerCase().includes(q) ||
      op.summary.toLowerCase().includes(q),
  );
}

/**
 * Validates path params, query params, and body requirement against the
 * OpenAPI schema metadata locally BEFORE checking credentials or making network calls.
 */
export function validateAndBuildOperationRequest(
  op: SpApiOperation,
  input: {
    pathParams: Record<string, string>;
    queryParams: Record<string, unknown>;
    body?: unknown;
  },
): { resolvedPath: string; query: Record<string, unknown> } {
  let resolvedPath = op.path;
  const missingPath: string[] = [];

  for (const param of op.pathParams) {
    const value = input.pathParams[param.name];
    if (value === undefined || value === "") {
      missingPath.push(param.name);
      continue;
    }
    if (param.enum && !param.enum.includes(value)) {
      throw new AxiError(
        `Path parameter "${param.name}" must be one of: ${param.enum.join(", ")} (got "${value}").`, "VALIDATION_ERROR",
      );
    }
    resolvedPath = resolvedPath.replace(`{${param.name}}`, encodeURIComponent(value));
  }

  if (missingPath.length > 0) {
    throw new AxiError(
      `${op.model}.${op.operationId} requires path parameter(s): ${missingPath.join(", ")}. Pass with --param name=value.`, "VALIDATION_ERROR",
    );
  }

  const missingQuery: string[] = [];
  for (const param of op.queryParams) {
    const value = input.queryParams[param.name];
    if (param.required && (value === undefined || value === null || value === "")) {
      missingQuery.push(param.name);
      continue;
    }
    if (value !== undefined && value !== null && param.enum && typeof value === "string") {
      if (!param.enum.includes(value)) {
        throw new AxiError(
          `Query parameter "${param.name}" must be one of: ${param.enum.join(", ")} (got "${value}").`, "VALIDATION_ERROR",
        );
      }
    }
  }

  if (missingQuery.length > 0) {
    throw new AxiError(
      `${op.model}.${op.operationId} requires query parameter(s): ${missingQuery.join(", ")}. Pass with --param name=value or --query '{...}'.`, "VALIDATION_ERROR",
    );
  }

  if (op.bodyRequired && input.body === undefined) {
    throw new AxiError(
      `${op.model}.${op.operationId} requires a JSON request body. Pass with --body '{...}' or --body-file <path>.`, "VALIDATION_ERROR",
    );
  }

  return { resolvedPath, query: input.queryParams };
}
