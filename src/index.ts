import { runAxiCli } from "axi-sdk-js";
import type { AxiRenderable } from "./lib/output.js";
import { VERSION } from "./version.js";
import { getCommandContext, type CommandContext } from "./context.js";
import { ENV_KEYS } from "./lib/env.js";
import { homeCommand } from "./commands/home.js";
import { specCommand, SPEC_HELP } from "./commands/spec.js";
import { opCommand, OP_HELP } from "./commands/op.js";
import { apiCommand, API_HELP } from "./commands/api.js";
import { marketplacesCommand, MARKETPLACES_HELP } from "./commands/marketplaces.js";
import { sellersCommand, SELLERS_HELP } from "./commands/sellers.js";
import { ordersCommand, ORDERS_HELP } from "./commands/orders.js";
import { catalogCommand, CATALOG_HELP } from "./commands/catalog.js";
import { listingsCommand, LISTINGS_HELP } from "./commands/listings.js";
import { productTypesCommand, PRODUCT_TYPES_HELP } from "./commands/product-types.js";
import { inventoryCommand, INVENTORY_HELP } from "./commands/inventory.js";
import { pricingCommand, PRICING_HELP } from "./commands/pricing.js";
import { feesCommand, FEES_HELP } from "./commands/fees.js";
import { financesCommand, FINANCES_HELP } from "./commands/finances.js";
import { reportsCommand, REPORTS_HELP } from "./commands/reports.js";
import { feedsCommand, FEEDS_HELP } from "./commands/feeds.js";
import { salesCommand, SALES_HELP } from "./commands/sales.js";
import { inboundCommand, INBOUND_HELP } from "./commands/inbound.js";
import { outboundCommand, OUTBOUND_HELP } from "./commands/outbound.js";
import { shippingCommand, SHIPPING_HELP } from "./commands/shipping.js";
import { notificationsCommand, NOTIFICATIONS_HELP } from "./commands/notifications.js";
import { tokensCommand, TOKENS_HELP } from "./commands/tokens.js";
import { aplusCommand, APLUS_HELP } from "./commands/aplus.js";
import { messagingCommand, MESSAGING_HELP } from "./commands/messaging.js";
import { dataKioskCommand, DATA_KIOSK_HELP } from "./commands/data-kiosk.js";
import { awdCommand, AWD_HELP } from "./commands/awd.js";
import { vendorCommand, VENDOR_HELP } from "./commands/vendor.js";
import { setupCommand, SETUP_HELP } from "./commands/setup.js";

export const DESCRIPTION =
  "Amazon Selling Partner API (SP-API) for agents - full schema-backed coverage across all 55+ API families and 395 operations with LWA OAuth2, sandbox/production modes, local OpenAPI validation, and token-efficient TOON output";

export const COMMAND_NAMES = [
  "spec",
  "op",
  "api",
  "marketplaces",
  "sellers",
  "orders",
  "catalog",
  "listings",
  "product-types",
  "inventory",
  "pricing",
  "fees",
  "finances",
  "reports",
  "feeds",
  "sales",
  "inbound",
  "outbound",
  "shipping",
  "notifications",
  "tokens",
  "aplus",
  "messaging",
  "data-kiosk",
  "awd",
  "vendor",
  "setup",
] as const;

const AUTH_LINES = `auth (production): ${ENV_KEYS.clientId}, ${ENV_KEYS.clientSecret}, ${ENV_KEYS.refreshToken}
auth (sandbox):    ${ENV_KEYS.sandboxClientId}, ${ENV_KEYS.sandboxClientSecret} (optional ${ENV_KEYS.sandboxAppId}, ${ENV_KEYS.sandboxRefreshToken})
defaults:          ${ENV_KEYS.sellerId}, ${ENV_KEYS.marketplaceId} (defaults to ATVPDKIKX0DER / US)
overrides:         ${ENV_KEYS.envMode}, ${ENV_KEYS.region}, ${ENV_KEYS.endpoint}, ${ENV_KEYS.tokenUrl}, ${ENV_KEYS.cacheDir}`;

export const TOP_LEVEL_HELP = `amazon-sp-axi - ${DESCRIPTION}

discovery & universal access (all 73 specs / 395 operations):
  spec models|ops|op|search    browse/search the complete bundled SP-API catalog
  op <model> <operationId>     execute any operation with local OpenAPI validation
  api <method> <path>          raw REST escape hatch
  marketplaces [query]         static reference: 23 marketplaces & NA/EU/FE endpoints

seller commands:
  sellers participations|account
  orders list|get|items|address|buyer|regulated|confirm-shipment|update-status|v2026-*
  catalog search|get
  listings get|search|put|patch|delete|restrictions
  product-types search|get
  inventory summaries|create|add|delete
  pricing competitive|list|item-offers|sku-offers|featured-batch|competitive-summary
  fees estimate-asin|estimate-sku|batch
  finances groups|events|events-by-group|events-by-order|transactions|transfers|payment-methods|remittance
  reports list|create|get|cancel|document|download|schedules|schedule-create|schedule-get|schedule-cancel
  feeds list|create|get|cancel|document|create-document
  sales metrics
  inbound plans|plan|create-plan|shipment|shipments-v0
  outbound list|get|create|cancel|tracking|preview
  shipping rates|purchase|track|cancel|mfn-get|mfn-offers|easy-ship-list
  notifications destinations|create-destination|get-destination|delete-destination|subscription|create-subscription|delete-subscription
  tokens rdt
  aplus search|get|create|update|validate|asin-relations|publish
  messaging actions|solicitations|request-review
  data-kiosk queries|create|get|cancel|document
  awd inventory|shipments|shipment|orders|order
  vendor models|op
  setup status|hooks|remove

global flags: --help, -v/--version, --json, --full, --confirm, --sandbox, --prod, --marketplace <id>, --seller <id>, --region <na|eu|fe>, --endpoint <url>

${AUTH_LINES}

Mutating operations require --confirm. Unknown flags exit 2.
run \`amazon-sp-axi <command> --help\` for a command reference.`;

interface HelpEntry {
  help: string;
}

export const COMMAND_HELP_MAP: Record<string, HelpEntry> = {
  spec: { help: SPEC_HELP },
  op: { help: OP_HELP },
  api: { help: API_HELP },
  marketplaces: { help: MARKETPLACES_HELP },
  sellers: { help: SELLERS_HELP },
  orders: { help: ORDERS_HELP },
  catalog: { help: CATALOG_HELP },
  listings: { help: LISTINGS_HELP },
  "product-types": { help: PRODUCT_TYPES_HELP },
  inventory: { help: INVENTORY_HELP },
  pricing: { help: PRICING_HELP },
  fees: { help: FEES_HELP },
  finances: { help: FINANCES_HELP },
  reports: { help: REPORTS_HELP },
  feeds: { help: FEEDS_HELP },
  sales: { help: SALES_HELP },
  inbound: { help: INBOUND_HELP },
  outbound: { help: OUTBOUND_HELP },
  shipping: { help: SHIPPING_HELP },
  notifications: { help: NOTIFICATIONS_HELP },
  tokens: { help: TOKENS_HELP },
  aplus: { help: APLUS_HELP },
  messaging: { help: MESSAGING_HELP },
  "data-kiosk": { help: DATA_KIOSK_HELP },
  awd: { help: AWD_HELP },
  vendor: { help: VENDOR_HELP },
  setup: { help: SETUP_HELP },
};

type Command = (args: string[], ctx: CommandContext) => Promise<AxiRenderable> | AxiRenderable;

function withContext(command: Command): (args: string[]) => Promise<AxiRenderable> {
  return async (args: string[]) => command(args, getCommandContext());
}

export async function main(): Promise<void> {
  await runAxiCli({
    description: DESCRIPTION,
    version: VERSION,
    topLevelHelp: TOP_LEVEL_HELP,
    getCommandHelp: (command: string) => COMMAND_HELP_MAP[command]?.help ?? null,
    home: withContext(homeCommand),
    commands: {
      spec: withContext(specCommand),
      op: withContext(opCommand),
      api: withContext(apiCommand),
      marketplaces: withContext(marketplacesCommand),
      sellers: withContext(sellersCommand),
      orders: withContext(ordersCommand),
      catalog: withContext(catalogCommand),
      listings: withContext(listingsCommand),
      "product-types": withContext(productTypesCommand),
      inventory: withContext(inventoryCommand),
      pricing: withContext(pricingCommand),
      fees: withContext(feesCommand),
      finances: withContext(financesCommand),
      reports: withContext(reportsCommand),
      feeds: withContext(feedsCommand),
      sales: withContext(salesCommand),
      inbound: withContext(inboundCommand),
      outbound: withContext(outboundCommand),
      shipping: withContext(shippingCommand),
      notifications: withContext(notificationsCommand),
      tokens: withContext(tokensCommand),
      aplus: withContext(aplusCommand),
      messaging: withContext(messagingCommand),
      "data-kiosk": withContext(dataKioskCommand),
      awd: withContext(awdCommand),
      vendor: withContext(vendorCommand),
      setup: withContext(setupCommand),
    },
  });
}

if (process.argv[1]?.endsWith("index.js")) {
  await main();
}
