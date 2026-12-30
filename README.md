# amazon-sp-axi

AXI-compliant CLI for the **Amazon Selling Partner API (SP-API)** — designed for AI agents and developers, following the [AXI principles](https://axi.md/) with token-efficient TOON output, disk-cached Login with Amazon (LWA) OAuth2 tokens, local OpenAPI validation, and **full coverage across all 55+ active SP-API families, 73 specification versions, and 395 operations**.

## Features

- **Complete SP-API Coverage**: Every operation from [`amzn/selling-partner-api-models`](https://github.com/amzn/selling-partner-api-models) (73 OpenAPI specs, 395 operations) is bundled as strongly-typed metadata in `src/data/operations.ts`.
- **Curated Seller & Fulfillment Commands**: Ergonomic shortcuts with compact tabular TOON output for `sellers`, `orders`, `catalog`, `listings`, `product-types`, `inventory`, `pricing`, `fees`, `finances`, `reports`, `feeds`, `sales`, `inbound`, `outbound`, `shipping`, `notifications`, `tokens`, `aplus`, `messaging`, `data-kiosk`, `awd`, and `vendor`.
- **Universal Schema-Validated Execution (`spec` + `op`)**: Browse/search any model or operation locally and invoke any of the 395 operations with local path/query/enum/body validation **before** checking credentials or making network calls.
- **LWA OAuth2 with Disk Cache**: Exchanges refresh tokens (or grantless `client_credentials` scopes for Notifications) and caches tokens on disk (`0600` permissions) with a 60-second expiry buffer and automatic single retry on `401`.
- **Production & Sandbox Modes**: Switch cleanly between production and sandbox via `AMAZON_SP_ENV` or `--sandbox` / `--prod`.
- **Marketplace & Region Routing**: Built-in static reference of 23 Amazon marketplaces across `na`, `eu`, and `fe` regions with automatic endpoint selection.
- **Mutation Safety Gate**: All mutating operations (`POST`, `PUT`, `PATCH`, `DELETE`) require `--confirm`.
- **Secret Redaction**: Client secrets, refresh tokens, access tokens, and Restricted Data Tokens (RDTs) are scrubbed from error messages.
- **Minimal Runtime**: Node.js >= 20, ESM, single runtime dependency (`axi-sdk-js`).

## Installation

### Install the CLI

```bash
npm install -g amazon-sp-axi
```

Verify the installation:

```bash
amazon-sp-axi --version
amazon-sp-axi
```

### Install the Agent Skill

This package ships an agent skill at `skills/amazon-sp-axi/SKILL.md` that assumes `amazon-sp-axi` is installed locally (not invoked via `npx`):

```bash
npx -y skills@latest add brycehamrick/amazon-sp-axi --skill amazon-sp-axi -g
```

## Setup & Authentication

1. Register an application in **Amazon Seller Central → Apps & Services → Develop Apps**.
2. Authorize your app (self-authorization for your own seller account, or OAuth for multi-seller apps) to obtain a **Refresh Token**.
3. Copy `.env.example` to `.env` (or export variables in your shell):

```bash
# Production LWA credentials
export AMAZON_LWA_CLIENT_ID="amzn1.application-oa2-client.your-client-id"
export AMAZON_LWA_CLIENT_SECRET="amzn1.oa2-cs.v1.your-client-secret"
export AMAZON_LWA_REFRESH_TOKEN="Atzr|your-refresh-token"

# Optional defaults (can be overridden per command)
export AMAZON_SELLER_ID="AXXXXXXXXXXXXX"
export AMAZON_MARKETPLACE_ID="ATVPDKIKX0DER"

# Optional Sandbox credentials
export AMAZON_SANDBOX_APP_ID="amzn1.sp.solution.your-app-id"
export AMAZON_SANDBOX_CLIENT_ID="amzn1.application-oa2-client.your-sandbox-client-id"
export AMAZON_SANDBOX_CLIENT_SECRET="amzn1.oa2-cs.v1.your-sandbox-client-secret"
# export AMAZON_SANDBOX_REFRESH_TOKEN="Atzr|your-sandbox-refresh-token"
```

### Optional Environment Overrides

| Variable | Default | Purpose |
| --- | --- | --- |
| `AMAZON_SP_ENV` | `production` | `production` or `sandbox` |
| `AMAZON_SP_REGION` | derived from marketplace | `na`, `eu`, or `fe` |
| `AMAZON_SP_ENDPOINT` | regional SP-API URL | Custom HTTPS-only endpoint override (no creds/query/fragment) |
| `AMAZON_SP_TOKEN_URL` | `https://api.amazon.com/auth/o2/token` | Custom HTTPS-only LWA token endpoint override |
| `AMAZON_SP_CACHE_DIR` | `~/.cache/amazon-sp-axi` | Directory for cached LWA tokens & daily call tally (`off` to disable) |

> **Security**: Never commit `.env` or credential exports. `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), and `*credentials*.csv`.

Check your setup status (works without making any API call):

```bash
amazon-sp-axi setup status
```

## Quick Start

```bash
# Orientation, auth readiness, spec counts, and daily call tally
amazon-sp-axi

# Browse marketplaces and endpoints
amazon-sp-axi marketplaces
amazon-sp-axi marketplaces US

# Browse the bundled SP-API catalog (73 specs / 395 operations)
amazon-sp-axi spec models
amazon-sp-axi spec ops ordersV0
amazon-sp-axi spec op listingsItems_2021-08-01 putListingsItem
amazon-sp-axi spec search inventory

# Seller info
amazon-sp-axi sellers participations
amazon-sp-axi sellers account

# Orders
amazon-sp-axi orders list --created-after 2026-01-01T00:00:00Z --max 20
amazon-sp-axi orders get 111-2222222-3333333
amazon-sp-axi orders items 111-2222222-3333333

# Catalog & Listings
amazon-sp-axi catalog search "stainless water bottle" --page-size 10
amazon-sp-axi catalog get B08N5WRWNW --included summaries,identifiers,salesRanks
amazon-sp-axi listings search --page-size 10
amazon-sp-axi listings get MY-SKU
amazon-sp-axi listings restrictions B08N5WRWNW

# FBA Inventory, Pricing & Fees
amazon-sp-axi inventory summaries --details
amazon-sp-axi pricing competitive --asins B08N5WRWNW
amazon-sp-axi pricing item-offers B08N5WRWNW --condition New
amazon-sp-axi fees estimate-asin B08N5WRWNW --body '{"FeesEstimateRequest":{"MarketplaceId":"ATVPDKIKX0DER","PriceToEstimateFees":{"ListingPrice":{"CurrencyCode":"USD","Amount":19.99}},"Identifier":"req-1"}}' --confirm

# Finances, Reports, Feeds & Sales
amazon-sp-axi finances groups --started-after 2026-01-01T00:00:00Z
amazon-sp-axi finances transactions --posted-after 2026-01-01T00:00:00Z
amazon-sp-axi reports list --types GET_MERCHANT_LISTINGS_ALL_DATA
amazon-sp-axi reports create --type GET_MERCHANT_LISTINGS_ALL_DATA --confirm
amazon-sp-axi reports download <reportDocumentId>
amazon-sp-axi feeds list
amazon-sp-axi sales metrics --interval 2026-01-01T00:00:00Z--2026-01-31T23:59:59Z --granularity Day

# Execute ANY of the 395 SP-API operations with local schema validation
amazon-sp-axi op sellers getMarketplaceParticipations
amazon-sp-axi op fulfillmentInbound_2024-03-20 listInboundPlans
amazon-sp-axi op vendorOrders getPurchaseOrders --param createdAfter=2026-01-01T00:00:00Z

# Raw REST escape hatch
amazon-sp-axi api get /sellers/v1/marketplaceParticipations
```

## Global Flags

| Flag | Description |
| --- | --- |
| `--help` | Show command reference |
| `-v`, `--version` | Print CLI version |
| `--json` | Emit raw JSON API response instead of TOON |
| `--full` | Disable default row/content truncation |
| `--confirm` | Required for mutating operations (`POST`/`PUT`/`PATCH`/`DELETE`) |
| `--sandbox` / `--prod` | Override `AMAZON_SP_ENV` for a single command |
| `--marketplace <id>` | Override `AMAZON_MARKETPLACE_ID` and auto-select region |
| `--seller <id>` | Override `AMAZON_SELLER_ID` |
| `--region <na\|eu\|fe>` | Override regional endpoint |
| `--endpoint <url>` | Override base SP-API HTTPS URL |

## Complete API Reference Coverage

Every active OpenAPI model from `amzn/selling-partner-api-models` is bundled in `src/data/operations.ts` and accessible via `amazon-sp-axi spec` and `amazon-sp-axi op`. Curated shortcut commands cover the most common seller and vendor workflows:

- **Core**: `sellers`, `orders` (v0 + 2026-01-01), `catalog` (2022-04-01), `listings` (2021-08-01 + restrictions), `product-types`
- **Inventory & Pricing**: `inventory` (FBA Inventory v1), `pricing` (v0 + 2022-05-01), `fees` (v0)
- **Finances & Analytics**: `finances` (v0 + 2024-06-19 + transfers + remittance), `reports` (2021-06-30), `feeds` (2021-06-30), `sales` (v1), `data-kiosk` (2023-11-15)
- **Fulfillment & Logistics**: `inbound` (2024-03-20 + v0), `outbound` (2020-07-01 + 2026-07-04), `shipping` (v1/v2 + merchant fulfillment + easy ship + tracking), `awd` (2024-05-09)
- **Content & Comms**: `aplus` (2020-11-01), `messaging` (v1 + 2026-04-20 + solicitations), `notifications` (v1), `tokens` (RDT 2021-03-01)
- **Vendor**: `vendor` (all 10 Vendor Retail Procurement & Direct Fulfillment models)
- **Additional Specialized Models (via `amazon-sp-axi op`)**: `action-items`, `action-plans`, `application-integrations`, `application-management`, `customer-feedback`, `delivery-by-amazon`, `external-fulfillment`, `fba-inbound-eligibility`, `invoices`, `promotions`, `replenishment`, `seller-wallet`, `services`, `shipment-invoicing`, `supply-sources`, `support`, `uploads`, `vehicles`.

Note: `authorization-api-model` and `fba-small-and-light-api-model` are deprecated/empty upstream in `amzn/selling-partner-api-models`.

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
npm run skill:check
npm pack --dry-run
```

To regenerate `src/data/operations.ts` from a fresh checkout of `amzn/selling-partner-api-models`:

```bash
git clone --depth 1 https://github.com/amzn/selling-partner-api-models.git /tmp/sp-api-models
node scripts/generate-spec.mjs /tmp/sp-api-models
npm run build
```

## Contributing to the AXI Catalog

This repository includes a prepared catalog entry at `catalog-contribution/catalog-entry.yaml` and notes in `catalog-contribution/README.md` for future submission to [`kunchenguid/axi`](https://github.com/kunchenguid/axi).

## License

MIT © Bryce Hamrick
