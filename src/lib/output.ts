// Shared output helpers. TOON renders `undefined` as `null`, and rows with
// differing key sets collapse into a verbose object list instead of a compact
// table. Always normalize list rows through `stableRows()`.

export type AxiRow = Record<string, unknown>;
export type AxiRenderable = string | AxiRow;

export function stableRows(rows: AxiRow[], preferredOrder: readonly string[] = []): AxiRow[] {
  if (rows.length === 0) return [];
  const keySet = new Set<string>(preferredOrder);
  for (const row of rows) {
    for (const key of Object.keys(row)) keySet.add(key);
  }
  const keys = [...keySet];
  return rows.map((row) => {
    const out: AxiRow = {};
    for (const key of keys) {
      const value = row[key];
      out[key] = value === undefined ? null : value;
    }
    return out;
  });
}

export function formatEmpty(message: string, help: string[]): AxiRow {
  return {
    count: 0,
    message,
    help,
  };
}

export function rawJson(data: unknown): AxiRow {
  if (data !== null && typeof data === "object" && !Array.isArray(data)) {
    return data as AxiRow;
  }
  return { data };
}
