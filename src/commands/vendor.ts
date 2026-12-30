import type { CommandContext } from "../context.js";
import { parseArgs } from "../lib/args.js";
import { listModels } from "../lib/spec.js";
import { stableRows, type AxiRenderable } from "../lib/output.js";
import { opCommand } from "./op.js";
import { unknownSubcommand } from "./shared.js";

export const VENDOR_HELP = `amazon-sp-axi vendor - Vendor Retail Procurement & Direct Fulfillment APIs

subcommands:
  vendor models                                   list all vendor & direct-fulfillment models
  vendor op <model> <operationId> [op flags...]   execute any vendor operation with schema validation

example:
  amazon-sp-axi vendor models
  amazon-sp-axi vendor op vendorOrders getPurchaseOrders --param createdAfter=2026-01-01T00:00:00Z`;

export async function vendorCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return VENDOR_HELP;
  const sub = args[0]!;
  const rest = args.slice(1);

  if (sub === "models") {
    const parsed = parseArgs(rest);
    const models = listModels({ filter: "vendor" });
    if (parsed.json) return { count: models.length, models };
    return {
      count: models.length,
      models: stableRows(
        models.map((m) => ({
          model: m.model,
          version: m.version,
          ops: m.operations,
          latest: m.latestInDir,
          title: m.title,
        })),
        ["model", "version", "ops", "latest", "title"],
      ),
      help: [
        `amazon-sp-axi spec ops ${models[0]!.model}`,
      ],
    };
  }

  if (sub === "op") {
    return opCommand(rest, ctx);
  }

  throw unknownSubcommand("vendor", sub, ["models", "op"]);
}
