// Guards the packaged skill against drift: valid YAML frontmatter whose name
// matches the package, no root SKILL.md, every COMMAND_NAMES entry mentioned,
// and no stale `amazon-sp-axi <command>` references.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { COMMAND_NAMES } from "../dist/index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const name = pkg.name;
const target = join(root, "skills", name, "SKILL.md");

if (existsSync(join(root, "SKILL.md"))) {
  console.error("Root SKILL.md found! Remove it so it does not shadow skills/amazon-sp-axi/SKILL.md.");
  process.exit(1);
}

let text;
try {
  text = readFileSync(target, "utf8");
} catch {
  console.error(`skills/${name}/SKILL.md is missing.`);
  process.exit(1);
}

const problems = [];
const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
if (!fmMatch) {
  problems.push("SKILL.md must start with YAML frontmatter (--- ... ---)");
} else {
  let fm;
  try {
    fm = parse(fmMatch[1]);
  } catch (err) {
    problems.push(`YAML frontmatter failed to parse: ${err.message}`);
  }
  if (fm) {
    if (fm.name !== name) problems.push(`frontmatter name is "${fm.name}", expected "${name}"`);
    if (typeof fm.description !== "string" || fm.description.length < 50) {
      problems.push("frontmatter description is missing or too short");
    }
    if (typeof fm.description === "string" && fm.description.length > 1024) {
      problems.push("frontmatter description exceeds 1024 characters");
    }
  }
}

const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
const mentioned = new Set([...body.matchAll(/amazon-sp-axi ([a-z][a-z0-9-]*)/g)].map((m) => m[1]));

for (const command of COMMAND_NAMES) {
  if (!mentioned.has(command)) {
    problems.push(`SKILL.md never mentions "amazon-sp-axi ${command}"`);
  }
}
for (const word of mentioned) {
  if (!COMMAND_NAMES.includes(word)) {
    problems.push(`SKILL.md mentions unknown command "amazon-sp-axi ${word}"`);
  }
}

if (!body.includes("AMAZON_LWA_CLIENT_ID")) problems.push("SKILL.md missing AMAZON_LWA_CLIENT_ID");
if (!body.includes("AMAZON_SANDBOX_CLIENT_ID")) problems.push("SKILL.md missing AMAZON_SANDBOX_CLIENT_ID");

if (problems.length > 0) {
  console.error(`skills/${name}/SKILL.md is stale:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`skills/${name}/SKILL.md is up to date (${COMMAND_NAMES.length} commands covered).`);
