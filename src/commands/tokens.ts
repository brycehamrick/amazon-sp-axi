import type { CommandContext } from "../context.js";
import { getStringFlag, parseArgs } from "../lib/args.js";
import { parseJsonInput } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
import type { AxiRenderable } from "../lib/output.js";

export const TOKENS_HELP = `amazon-sp-axi tokens - Tokens API (2021-03-01) for Restricted Data Tokens (RDT)

subcommands:
  tokens rdt --body <json> --confirm

example:
  amazon-sp-axi tokens rdt --body '{"restrictedResources":[{"method":"GET","path":"/orders/v0/orders","dataElements":["buyerInfo","shippingAddress"]}]}' --confirm`;

export async function tokensCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return TOKENS_HELP;
  const sub = args[0]!;
  if (sub !== "rdt") throw unknownSubcommand("tokens", sub, ["rdt"]);
  const parsed = parseArgs(args.slice(1), { valueFlags: ["body"] });
  const body = parseJsonInput(getStringFlag(parsed.flags, "body"), "--body");
  const raw = await callSchemaOp(ctx, parsed, "tokens_2021-03-01", "createRestrictedDataToken", { body });
  return finishResponse(raw, parsed, (d) => d);
}
