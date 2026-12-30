import { AxiError } from "axi-sdk-js";
import type { SpEnvMode } from "./env.js";

export interface ParsedArgs {
  positionals: string[];
  flags: Record<string, string | string[] | boolean>;
  json: boolean;
  full: boolean;
  confirm: boolean;
  rdt: boolean;
  envMode?: SpEnvMode;
  marketplaceId?: string;
  sellerId?: string;
  region?: string;
  endpoint?: string;
}

const GLOBAL_BOOLEAN_FLAGS = new Set(["json", "full", "confirm", "rdt", "sandbox", "prod"]);
const GLOBAL_VALUE_FLAGS = new Set(["marketplace", "seller", "region", "endpoint"]);

export function parseArgs(
  rawArgs: string[],
  spec: { booleanFlags?: readonly string[]; valueFlags?: readonly string[]; allowUnknown?: boolean } = {},
): ParsedArgs {
  const booleanSet = new Set([...GLOBAL_BOOLEAN_FLAGS, ...(spec.booleanFlags ?? [])]);
  const valueSet = new Set([...GLOBAL_VALUE_FLAGS, ...(spec.valueFlags ?? [])]);
  const positionals: string[] = [];
  const flags: Record<string, string | string[] | boolean> = {};

  for (let i = 0; i < rawArgs.length; i++) {
    const token = rawArgs[i]!;
    if (token === "--") {
      positionals.push(...rawArgs.slice(i + 1));
      break;
    }
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }
    const eqIndex = token.indexOf("=");
    const name = eqIndex === -1 ? token.slice(2) : token.slice(2, eqIndex);
    const inlineValue = eqIndex === -1 ? undefined : token.slice(eqIndex + 1);

    if (booleanSet.has(name)) {
      if (inlineValue !== undefined) {
        const lower = inlineValue.toLowerCase();
        if (lower === "true" || lower === "1") flags[name] = true;
        else if (lower === "false" || lower === "0") flags[name] = false;
        else throw new AxiError(`Flag --${name} expects a boolean, got "${inlineValue}".`, "VALIDATION_ERROR");
      } else {
        flags[name] = true;
      }
      continue;
    }

    if (valueSet.has(name) || spec.allowUnknown) {
      let value: string;
      if (inlineValue !== undefined) {
        value = inlineValue;
      } else {
        const next = rawArgs[i + 1];
        if (next === undefined || next.startsWith("--")) {
          throw new AxiError(`Flag --${name} requires a value.`, "VALIDATION_ERROR");
        }
        value = next;
        i++;
      }
      const existing = flags[name];
      if (existing === undefined) {
        flags[name] = value;
      } else if (Array.isArray(existing)) {
        existing.push(value);
      } else if (typeof existing === "string") {
        flags[name] = [existing, value];
      } else {
        flags[name] = value;
      }
      continue;
    }

    throw new AxiError(`Unknown flag: --${name}`, "VALIDATION_ERROR");
  }

  if (flags.sandbox && flags.prod) {
    throw new AxiError("Cannot pass both --sandbox and --prod.", "VALIDATION_ERROR");
  }

  return {
    positionals,
    flags,
    json: Boolean(flags.json),
    full: Boolean(flags.full),
    confirm: Boolean(flags.confirm),
    rdt: Boolean(flags.rdt),
    envMode: flags.sandbox ? "sandbox" : flags.prod ? "production" : undefined,
    marketplaceId: getStringFlag(flags, "marketplace"),
    sellerId: getStringFlag(flags, "seller"),
    region: getStringFlag(flags, "region"),
    endpoint: getStringFlag(flags, "endpoint"),
  };
}

export function getStringFlag(
  flags: Record<string, string | string[] | boolean>,
  name: string,
): string | undefined {
  const v = flags[name];
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v[v.length - 1];
  return undefined;
}

export function getStringListFlag(
  flags: Record<string, string | string[] | boolean>,
  name: string,
): string[] {
  const v = flags[name];
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v;
  return [];
}

export function requireConfirm(confirmed: boolean, action: string): void {
  if (!confirmed) {
    throw new AxiError(
      `${action} is a mutating operation. Re-run with --confirm to execute it.`, "VALIDATION_ERROR",
    );
  }
}
