import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(repoRoot, "bin", "amazon-sp-axi.js");

function cleanEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, AMAZON_SP_CACHE_DIR: "off" };
  for (const key of Object.keys(env)) {
    if (key.startsWith("AMAZON_") && key !== "AMAZON_SP_CACHE_DIR") {
      delete env[key];
    }
  }
  return env;
}

describe("built CLI binary smoke tests", () => {
  it("prints version with -v", () => {
    const out = execFileSync(process.execPath, [bin, "-v"], { env: cleanEnv(), encoding: "utf8" });
    expect(out.trim()).toBe("0.1.0");
  });

  it("prints marketplaces without credentials", () => {
    const out = execFileSync(process.execPath, [bin, "marketplaces", "US"], { env: cleanEnv(), encoding: "utf8" });
    expect(out).toContain("ATVPDKIKX0DER");
  });

  it("prints spec models without credentials", () => {
    const out = execFileSync(process.execPath, [bin, "spec", "models"], { env: cleanEnv(), encoding: "utf8" });
    expect(out).toContain("orders_2026-01-01");
    const all = execFileSync(process.execPath, [bin, "spec", "models", "--all"], { env: cleanEnv(), encoding: "utf8" });
    expect(all).toContain("ordersV0");
  });

  it("exits 2 on unknown flags", () => {
    let exitCode = 0;
    try {
      execFileSync(process.execPath, [bin, "marketplaces", "--unknown-flag"], { env: cleanEnv(), encoding: "utf8" });
    } catch (err: unknown) {
      exitCode = (err as { status?: number }).status ?? 1;
    }
    expect(exitCode).toBe(2);
  });
});
