import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { getLwaAccessToken } from "../src/api/token.js";
import { jsonResponse } from "./helpers.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("LWA token exchange & cache", () => {
  it("caches tokens on disk with 0600 permissions", async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), "sp-axi-tok-"));
    dirs.push(cacheDir);
    let calls = 0;
    const fetchImpl: typeof fetch = async () => {
      calls++;
      return jsonResponse({ access_token: "Atza|cached-token", expires_in: 3600 });
    };
    const creds = {
      mode: "production" as const,
      clientId: "cid",
      clientSecret: "csecret",
      refreshToken: "Atzr|rtok",
    };

    const t1 = await getLwaAccessToken({ creds, tokenUrl: "https://api.amazon.com/auth/o2/token", cacheDir, fetchImpl });
    const t2 = await getLwaAccessToken({ creds, tokenUrl: "https://api.amazon.com/auth/o2/token", cacheDir, fetchImpl });
    expect(t1).toBe("Atza|cached-token");
    expect(t2).toBe("Atza|cached-token");
    expect(calls).toBe(1);

    const files = (await import("node:fs")).readdirSync(cacheDir);
    expect(files.length).toBe(1);
    const mode = statSync(join(cacheDir, files[0]!)).mode & 0o777;
    expect(mode).toBe(0o600);
  });

  it("supports grantless client_credentials scope", async () => {
    let seenBody = "";
    const fetchImpl: typeof fetch = async (_url, init) => {
      seenBody = String(init?.body ?? "");
      return jsonResponse({ access_token: "Atza|grantless-token", expires_in: 3600 });
    };
    const token = await getLwaAccessToken({
      creds: { mode: "production", clientId: "cid", clientSecret: "csecret" },
      tokenUrl: "https://api.amazon.com/auth/o2/token",
      cacheDir: null,
      scope: "sellingpartnerapi::notifications",
      fetchImpl,
    });
    expect(token).toBe("Atza|grantless-token");
    expect(seenBody).toContain("grant_type=client_credentials");
    expect(seenBody).toContain("scope=sellingpartnerapi%3A%3Anotifications");
  });
});
