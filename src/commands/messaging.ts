import type { CommandContext } from "../context.js";
import { parseArgs } from "../lib/args.js";
import { requirePositional } from "../lib/coerce.js";
import { callSchemaOp, finishResponse, unknownSubcommand } from "./shared.js";
import type { AxiRenderable } from "../lib/output.js";

export const MESSAGING_HELP = `amazon-sp-axi messaging - Messaging (v1) & Solicitations (v1) APIs

subcommands:
  messaging actions <orderId>               getMessagingActionsForOrder
  messaging solicitations <orderId>         getSolicitationActionsForOrder
  messaging request-review <orderId> --confirm

Additional messaging and messaging_2026-04-20 operations are available via \`amazon-sp-axi op\`.`;

export async function messagingCommand(args: string[], ctx: CommandContext): Promise<AxiRenderable> {
  if (args.length === 0) return MESSAGING_HELP;
  const sub = args[0]!;
  const rest = args.slice(1);

  if (sub === "actions") {
    const parsed = parseArgs(rest);
    const amazonOrderId = requirePositional(parsed.positionals[0], "orderId");
    const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
    const raw = await callSchemaOp(ctx, parsed, "messaging", "getMessagingActionsForOrder", {
      pathParams: { amazonOrderId },
      queryParams: { marketplaceIds: marketplaceId },
    });
    return finishResponse(raw, parsed, (d) => d);
  }

  if (sub === "solicitations") {
    const parsed = parseArgs(rest);
    const amazonOrderId = requirePositional(parsed.positionals[0], "orderId");
    const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
    const raw = await callSchemaOp(ctx, parsed, "solicitations", "getSolicitationActionsForOrder", {
      pathParams: { amazonOrderId },
      queryParams: { marketplaceIds: marketplaceId },
    });
    return finishResponse(raw, parsed, (d) => d);
  }

  if (sub === "request-review") {
    const parsed = parseArgs(rest);
    const amazonOrderId = requirePositional(parsed.positionals[0], "orderId");
    const marketplaceId = ctx.client.marketplaceId(parsed.marketplaceId);
    const raw = await callSchemaOp(ctx, parsed, "solicitations", "createProductReviewAndSellerFeedbackSolicitation", {
      pathParams: { amazonOrderId },
      queryParams: { marketplaceIds: marketplaceId },
    });
    return finishResponse(raw, parsed, (d) => d);
  }

  throw unknownSubcommand("messaging", sub, ["actions", "solicitations", "request-review"]);
}
