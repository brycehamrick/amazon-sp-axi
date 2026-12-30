import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { COMMAND_NAMES } from "../src/index.js";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = join(repoRoot, "skills", "amazon-sp-axi");
const skillPath = join(skillDir, "SKILL.md");
const raw = readFileSync(skillPath, "utf8");
const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8")) as {
  name: string;
  files?: string[];
};

function frontmatter(): Record<string, unknown> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  if (!match) throw new Error("skills/amazon-sp-axi/SKILL.md has no YAML frontmatter");
  return parse(match[1]!) as Record<string, unknown>;
}

const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");

function commandsMentioned(): string[] {
  return [...body.matchAll(/amazon-sp-axi ([a-z][a-z0-9-]*)/g)].map((m) => m[1]!);
}

describe("skills/amazon-sp-axi/SKILL.md", () => {
  it("has valid YAML frontmatter matching package name and constraints", () => {
    const fm = frontmatter();
    expect(fm["name"]).toBe(pkg.name);
    expect(fm["name"]).toBe(basename(skillDir));
    const desc = String(fm["description"]);
    expect(desc.length).toBeGreaterThan(40);
    expect(desc.length).toBeLessThanOrEqual(1024);
    expect(desc).not.toMatch(/[\r\n]/);
  });

  it("ships in package files and has no shadowing root SKILL.md", () => {
    expect((pkg.files ?? []).includes("skills")).toBe(true);
    expect(existsSync(join(repoRoot, "SKILL.md"))).toBe(false);
    const skills = readdirSync(join(repoRoot, "skills"), { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(repoRoot, "skills", e.name, "SKILL.md")))
      .map((e) => e.name);
    expect(skills).toEqual(["amazon-sp-axi"]);
  });

  it("mentions every registered command and no stale commands", () => {
    const mentioned = new Set(commandsMentioned());
    expect(COMMAND_NAMES.filter((c) => !mentioned.has(c))).toEqual([]);
    expect([...mentioned].filter((w) => !(COMMAND_NAMES as readonly string[]).includes(w))).toEqual([]);
  });

  it("assumes local installation rather than npx", () => {
    expect(body).toContain("do not launch it via `npx`");
  });
});
