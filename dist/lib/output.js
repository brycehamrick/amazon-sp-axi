// Shared output helpers. TOON renders `undefined` as `null`, and rows with
// differing key sets collapse into a verbose object list instead of a compact
// table. Always normalize list rows through `stableRows()`.
export function stableRows(rows, preferredOrder = []) {
    if (rows.length === 0)
        return [];
    const keySet = new Set(preferredOrder);
    for (const row of rows) {
        for (const key of Object.keys(row))
            keySet.add(key);
    }
    const keys = [...keySet];
    return rows.map((row) => {
        const out = {};
        for (const key of keys) {
            const value = row[key];
            out[key] = value === undefined ? null : value;
        }
        return out;
    });
}
export function formatEmpty(message, help) {
    return {
        count: 0,
        message,
        help,
    };
}
export function rawJson(data) {
    if (data !== null && typeof data === "object" && !Array.isArray(data)) {
        return data;
    }
    return { data };
}
