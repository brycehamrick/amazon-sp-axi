import { AxiError } from "axi-sdk-js";
import type { CommandContext } from "../context.js";
import { parseArgs } from "../lib/args.js";
import { credentialStatus } from "../lib/auth.js";
import { ENV_KEYS, resolveCacheDir } from "../lib/env.js";
import type { AxiRenderable } from "../lib/output.js";
import { unknownSubcommand } from "./shared.js";

export const SETUP_HELP = `amazon-sp-axi setup - inspect setup status and ambient session configuration

subcommands:
  setup status    show credential readiness, cache directory, and env keys
  setup hooks     print recommended shell/agent session hook snippet
  setup remove    explain how to remove any configured hooks`;

export function setupCommand(args: string[], ctx: CommandContext): AxiRenderable {
  if (args.length === 0) return SETUP_HELP;
  const sub = args[0]!;
  parseArgs(args.slice(1));

  if (sub === "status") {
    const status = credentialStatus(ctx.env);
    return {
      ...status,
      cache_dir: resolveCacheDir(ctx.env),
      env_keys: Object.values(ENV_KEYS),
      help: [
        "amazon-sp-axi sellers participations",
        "amazon-sp-axi spec models",
      ],
    };
  }

  if (sub === "hooks") {
    return {
      snippet: `# Optional ambient check for amazon-sp-axi\nif command -v amazon-sp-axi >/dev/null 2>&1; then amazon-sp-axi setup status; fi`,
      note: "No files were modified. Add this snippet to your agent/session hook if desired.",
    };
  }

  if (sub === "remove") {
    return {
      message: "amazon-sp-axi does not automatically install persistent shell hooks. Remove any manually added snippet from your profile.",
    };
  }

  throw unknownSubcommand("setup", sub, ["status", "hooks", "remove"]);
}
