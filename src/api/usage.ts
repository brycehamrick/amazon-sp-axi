import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface UsageRecord {
  date: string;
  count: number;
  lastEndpoint?: string;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function usageFilePath(cacheDir: string): string {
  return join(cacheDir, "daily-usage.json");
}

export function readDailyUsage(cacheDir: string | null): UsageRecord {
  const date = todayUtc();
  if (!cacheDir) return { date, count: 0 };
  try {
    const parsed = JSON.parse(readFileSync(usageFilePath(cacheDir), "utf8")) as Partial<UsageRecord>;
    if (parsed.date === date && typeof parsed.count === "number") {
      return { date, count: parsed.count, lastEndpoint: parsed.lastEndpoint };
    }
    return { date, count: 0 };
  } catch {
    return { date, count: 0 };
  }
}

export function recordApiCall(cacheDir: string | null, endpoint: string): void {
  if (!cacheDir) return;
  try {
    const current = readDailyUsage(cacheDir);
    const next: UsageRecord = {
      date: todayUtc(),
      count: current.count + 1,
      lastEndpoint: endpoint,
    };
    mkdirSync(cacheDir, { recursive: true, mode: 0o700 });
    const file = usageFilePath(cacheDir);
    writeFileSync(file, JSON.stringify(next), { encoding: "utf8", mode: 0o600 });
    chmodSync(file, 0o600);
  } catch {
    // Non-fatal
  }
}
