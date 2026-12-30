import { readFileSync } from "node:fs";
import { AxiError } from "axi-sdk-js";

export function parseCsv(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseIntFlag(raw: string | undefined, name: string, opts?: { min?: number; max?: number }): number | undefined {
  if (raw === undefined) return undefined;
  if (!/^-?\d+$/.test(raw.trim())) {
    throw new AxiError(`--${name} must be an integer (got "${raw}").`, "VALIDATION_ERROR");
  }
  const n = Number.parseInt(raw.trim(), 10);
  if (opts?.min !== undefined && n < opts.min) {
    throw new AxiError(`--${name} must be >= ${opts.min} (got ${n}).`, "VALIDATION_ERROR");
  }
  if (opts?.max !== undefined && n > opts.max) {
    throw new AxiError(`--${name} must be <= ${opts.max} (got ${n}).`, "VALIDATION_ERROR");
  }
  return n;
}

export function parseJsonInput(raw: string | undefined, label: string): unknown {
  if (raw === undefined) return undefined;
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new AxiError(
      `${label} must be valid JSON: ${err instanceof Error ? err.message : String(err)}`, "VALIDATION_ERROR",
    );
  }
}

export function readJsonFile(path: string, label: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (err) {
    throw new AxiError(
      `Could not read ${label} file "${path}": ${err instanceof Error ? err.message : String(err)}`, "VALIDATION_ERROR",
    );
  }
  return parseJsonInput(text, label);
}

export function parseKeyValuePairs(pairs: string[], label: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx <= 0) {
      throw new AxiError(`${label} entries must be key=value (got "${pair}").`, "VALIDATION_ERROR");
    }
    out[pair.slice(0, idx).trim()] = pair.slice(idx + 1);
  }
  return out;
}

export function requirePositional(value: string | undefined, name: string, hint?: string): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new AxiError(`Missing required argument <${name}>.${hint ? " " + hint : ""}`, "VALIDATION_ERROR");
  }
  return trimmed;
}
