import { createHash } from "node:crypto";

/** Stable SHA-256 digest (first 16 hex chars) for sync ledger keys. */
export function hashContent(content: string): string {
  return createHash("sha256")
    .update(content, "utf8")
    .digest("hex")
    .slice(0, 16);
}

/** Deterministic JSON hash — keys sorted recursively. */
export function hashJson(value: unknown): string {
  return hashContent(stableStringify(value));
}

/** Hash remote asset identity; include `updatedAt` when available from storage. */
export function hashUrl(url: string, updatedAt?: string | null): string {
  const normalized = url.trim();
  const stamp = updatedAt?.trim() ?? "";
  return hashContent(`${normalized}\n${stamp}`);
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}
