import { AxiError } from "axi-sdk-js";
import { parseArgs } from "../lib/args.js";
import { requirePositional } from "../lib/coerce.js";
import { findModel, findOperation, listModels, listOperationsForModel, searchOperations } from "../lib/spec.js";
import { formatEmpty, stableRows } from "../lib/output.js";
import { limitRows } from "../lib/truncate.js";
import { unknownSubcommand } from "./shared.js";
export const SPEC_HELP = `amazon-sp-axi spec - browse all bundled SP-API OpenAPI models and operations

subcommands:
  spec models [--filter <q>] [--all]     list API models (latest per family by default; --all shows all versions)
  spec ops <model>                       list all operations for a model or directory slug
  spec op <model> <operationId>          show method, path, path/query params, enums, body requirement
  spec search <query>                    search across all 395 operations by id, path, model, or summary

examples:
  amazon-sp-axi spec models
  amazon-sp-axi spec ops ordersV0
  amazon-sp-axi spec op listingsItems_2021-08-01 putListingsItem
  amazon-sp-axi spec search shipment`;
export function specCommand(args, _ctx) {
    if (args.length === 0)
        return SPEC_HELP;
    const sub = args[0];
    const rest = args.slice(1);
    if (sub === "models") {
        const parsed = parseArgs(rest, { booleanFlags: ["all"], valueFlags: ["filter"] });
        const filter = typeof parsed.flags.filter === "string" ? parsed.flags.filter : undefined;
        const models = listModels({ latestOnly: !parsed.flags.all, filter });
        if (parsed.json)
            return { count: models.length, models };
        if (models.length === 0) {
            return formatEmpty(`No SP-API models matched "${filter ?? ""}".`, ["amazon-sp-axi spec models"]);
        }
        const { items, truncated, total } = limitRows(models, 60, parsed.full);
        return {
            count: total,
            shown: items.length,
            truncated,
            models: stableRows(items.map((m) => ({
                model: m.model,
                version: m.version,
                ops: m.operations,
                latest: m.latestInDir,
                title: m.title,
            })), ["model", "version", "ops", "latest", "title"]),
            help: [
                `amazon-sp-axi spec ops ${items[0].model}`,
                "amazon-sp-axi spec models --all",
            ],
        };
    }
    if (sub === "ops") {
        const parsed = parseArgs(rest);
        const modelArg = requirePositional(parsed.positionals[0], "model", "Run `amazon-sp-axi spec models` to list models.");
        const meta = findModel(modelArg);
        if (!meta) {
            throw new AxiError(`SP-API model "${modelArg}" not found. Run \`amazon-sp-axi spec models\`.`, "NOT_FOUND");
        }
        const ops = listOperationsForModel(meta.model);
        if (parsed.json)
            return { model: meta, operations: ops };
        return {
            model: meta.model,
            version: meta.version,
            title: meta.title,
            count: ops.length,
            operations: stableRows(ops.map((o) => ({
                operationId: o.operationId,
                method: o.method,
                path: o.path,
                mutation: o.mutation,
                deprecated: o.deprecated,
                summary: o.summary,
            })), ["operationId", "method", "path", "mutation", "deprecated", "summary"]),
            help: ops[0]
                ? [
                    `amazon-sp-axi spec op ${meta.model} ${ops[0].operationId}`,
                    `amazon-sp-axi op ${meta.model} ${ops[0].operationId} --help`,
                ]
                : [],
        };
    }
    if (sub === "op") {
        const parsed = parseArgs(rest);
        const modelArg = requirePositional(parsed.positionals[0], "model");
        const opId = requirePositional(parsed.positionals[1], "operationId");
        const op = findOperation(modelArg, opId);
        if (!op) {
            throw new AxiError(`Operation "${modelArg}.${opId}" not found.`, "NOT_FOUND");
        }
        if (parsed.json)
            return op;
        return {
            model: op.model,
            dir: op.dir,
            version: op.version,
            operationId: op.operationId,
            method: op.method,
            path: op.path,
            mutation: op.mutation,
            deprecated: op.deprecated,
            body_required: op.bodyRequired,
            has_body: op.hasBody,
            summary: op.summary,
            path_params: stableRows(op.pathParams.map((p) => ({ name: p.name, type: p.type, required: p.required, enum: p.enum?.join("|") ?? null })), ["name", "type", "required", "enum"]),
            query_params: stableRows(op.queryParams.map((p) => ({ name: p.name, type: p.type, required: p.required, enum: p.enum?.join("|") ?? null })), ["name", "type", "required", "enum"]),
            help: [
                `amazon-sp-axi op ${op.model} ${op.operationId}${op.mutation ? " --confirm" : ""}`,
            ],
        };
    }
    if (sub === "search") {
        const parsed = parseArgs(rest);
        const query = requirePositional(parsed.positionals.join(" "), "query");
        const matches = searchOperations(query);
        if (parsed.json)
            return { count: matches.length, operations: matches };
        if (matches.length === 0) {
            return formatEmpty(`No SP-API operations matched "${query}".`, ["amazon-sp-axi spec models"]);
        }
        const { items, truncated, total } = limitRows(matches, 30, parsed.full);
        return {
            count: total,
            shown: items.length,
            truncated,
            operations: stableRows(items.map((o) => ({
                model: o.model,
                operationId: o.operationId,
                method: o.method,
                path: o.path,
                mutation: o.mutation,
            })), ["model", "operationId", "method", "path", "mutation"]),
            help: [
                `amazon-sp-axi spec op ${items[0].model} ${items[0].operationId}`,
                `amazon-sp-axi op ${items[0].model} ${items[0].operationId}${items[0].mutation ? " --confirm" : ""}`,
            ],
        };
    }
    throw unknownSubcommand("spec", sub, ["models", "ops", "op", "search"]);
}
