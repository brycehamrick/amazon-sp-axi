---
name: amazon-sp-axi
description: "Use amazon-sp-axi for Amazon Selling Partner API (SP-API) tasks - orders, catalog, listings, inventory, pricing, fees, finances, reports, feeds, sales, inbound/outbound fulfillment, shipping, notifications, RDT tokens, A+ content, messaging, Data Kiosk, AWD, vendor APIs, and schema-validated access to all 395 operations - instead of calling SP-API REST endpoints directly."
---

# amazon-sp-axi

AXI-compliant CLI for the Amazon Selling Partner API (SP-API) with full schema-backed coverage across all 55+ API families, 73 OpenAPI versions, and 395 operations.

Assume `amazon-sp-axi` is already installed locally on `PATH` (for example via `npm install -g amazon-sp-axi`). Invoke `amazon-sp-axi` directly — do not launch it via `npx`.

## When to use

- Reading or managing Amazon Seller Central or Vendor Central data via SP-API.
- Inspecting any SP-API operation schema, parameters, enums, or required body fields before making a call.
- Running seller workflows (orders, listings, catalog, FBA inventory, pricing, fees, finances, reports, feeds, sales metrics, inbound/outbound shipments, shipping, notifications, A+ content, messaging, Data Kiosk, AWD, vendor).

## Authentication & Environment

Production (default):
- `AMAZON_LWA_CLIENT_ID`
- `AMAZON_LWA_CLIENT_SECRET`
- `AMAZON_LWA_REFRESH_TOKEN`

Sandbox (`--sandbox` or `AMAZON_SP_ENV=sandbox`):
- `AMAZON_SANDBOX_CLIENT_ID`
- `AMAZON_SANDBOX_CLIENT_SECRET`
- Optional: `AMAZON_SANDBOX_APP_ID`, `AMAZON_SANDBOX_REFRESH_TOKEN`

Defaults and overrides:
- `AMAZON_SELLER_ID` (default seller ID for listings commands)
- `AMAZON_MARKETPLACE_ID` (defaults to `ATVPDKIKX0DER`, US; auto-selects region `na`/`eu`/`fe`)
- `AMAZON_SP_ENV` (`production` or `sandbox`)
- `AMAZON_SP_REGION` (`na`, `eu`, or `fe`)
- `AMAZON_SP_ENDPOINT` (optional HTTPS-only endpoint override)
- `AMAZON_SP_TOKEN_URL` (defaults to `https://api.amazon.com/auth/o2/token`)
- `AMAZON_SP_CACHE_DIR` (token + daily usage tally cache; set `off` to disable)

## Commands

Run `amazon-sp-axi` with no arguments for orientation, auth readiness, spec counts, and daily call tally.

### Universal Schema & Escape Hatches
- `amazon-sp-axi spec` — browse/search all 55 API families, 73 versions, and 395 operations (`models`, `ops <model>`, `op <model> <operationId>`, `search <query>`).
- `amazon-sp-axi op` — execute any of the 395 operations with local OpenAPI parameter validation before credentials or network (`--param k=v`, `--query <json>`, `--body <json>`, `--body-file <path>`, `--rdt-token`, `--scope`).
- `amazon-sp-axi api` — raw REST escape hatch (`get|post|put|patch|delete <path>`).
- `amazon-sp-axi marketplaces` — static reference for all 23 marketplaces and NA/EU/FE production and sandbox endpoints.

### Seller & Fulfillment Commands
- `amazon-sp-axi sellers` — `participations`, `account`.
- `amazon-sp-axi orders` — `list`, `get`, `items`, `address`, `buyer`, `regulated`, `confirm-shipment`, `update-status`, `v2026-search`, `v2026-get`.
- `amazon-sp-axi catalog` — `search`, `get` (Catalog Items 2022-04-01).
- `amazon-sp-axi listings` — `get`, `search`, `put`, `patch`, `delete`, `restrictions`.
- `amazon-sp-axi product-types` — `search`, `get`.
- `amazon-sp-axi inventory` — `summaries`, `create`, `add`, `delete` (FBA Inventory v1).
- `amazon-sp-axi pricing` — `competitive`, `list`, `item-offers`, `sku-offers`, `featured-batch`, `competitive-summary`.
- `amazon-sp-axi fees` — `estimate-asin`, `estimate-sku`, `batch`.
- `amazon-sp-axi finances` — `groups`, `events`, `events-by-group`, `events-by-order`, `transactions`, `transfers`, `payment-methods`, `remittance`.
- `amazon-sp-axi reports` — `list`, `create`, `get`, `cancel`, `document`, `download`, `schedules`, `schedule-create`, `schedule-get`, `schedule-cancel`.
- `amazon-sp-axi feeds` — `list`, `create`, `get`, `cancel`, `document`, `create-document`.
- `amazon-sp-axi sales` — `metrics`.
- `amazon-sp-axi inbound` — `plans`, `plan`, `create-plan`, `shipment`, `shipments-v0`.
- `amazon-sp-axi outbound` — `list`, `get`, `create`, `cancel`, `tracking`, `preview`.
- `amazon-sp-axi shipping` — `rates`, `purchase`, `track`, `cancel`, `mfn-get`, `mfn-offers`, `easy-ship-list`.
- `amazon-sp-axi notifications` — `destinations`, `create-destination`, `get-destination`, `delete-destination`, `subscription`, `create-subscription`, `delete-subscription`.
- `amazon-sp-axi tokens` — `rdt` (Restricted Data Token for PII access).
- `amazon-sp-axi aplus` — `search`, `get`, `create`, `update`, `validate`, `asin-relations`, `publish`.
- `amazon-sp-axi messaging` — `actions`, `solicitations`, `request-review`.
- `amazon-sp-axi data-kiosk` — `queries`, `create`, `get`, `cancel`, `document`.
- `amazon-sp-axi awd` — `inventory`, `shipments`, `shipment`, `orders`, `order`.
- `amazon-sp-axi vendor` — `models`, `op` (all vendor retail procurement and direct fulfillment models).
- `amazon-sp-axi setup` — `status`, `hooks`, `remove`.

## Conventions

- Pass `--json` when you need the raw SP-API JSON payload; default output is token-efficient TOON.
- Pass `--full` to disable default list/content truncation.
- Pass `--confirm` on any mutating operation (`POST`, `PUT`, `PATCH`, `DELETE`). Without it, commands exit with `VALIDATION_ERROR` (exit code 2).
- Pass `--sandbox` or `--prod` to switch environments per command; pass `--marketplace <id>` or `--region <na|eu|fe>` to route to the right regional endpoint.
- Always inspect `amazon-sp-axi spec op <model> <operationId>` before calling unfamiliar operations via `amazon-sp-axi op`.
- Never echo or commit credentials, refresh tokens, access tokens, or RDTs.
