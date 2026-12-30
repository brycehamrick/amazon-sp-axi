export function truncateText(value, max = 120) {
    if (value === null || value === undefined)
        return null;
    const str = String(value).replace(/\s+/g, " ").trim();
    if (!str)
        return null;
    if (str.length <= max)
        return str;
    return str.slice(0, Math.max(1, max - 3)) + "...";
}
export function limitRows(rows, limit, full) {
    if (full || rows.length <= limit) {
        return { items: rows, truncated: false, total: rows.length };
    }
    return { items: rows.slice(0, limit), truncated: true, total: rows.length };
}
