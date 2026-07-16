/** Stable SHA-256 digest (first 16 hex chars) for sync ledger keys. */
export declare function hashContent(content: string): string;
/** Deterministic JSON hash — keys sorted recursively. */
export declare function hashJson(value: unknown): string;
/** Hash remote asset identity; include `updatedAt` when available from storage. */
export declare function hashUrl(url: string, updatedAt?: string | null): string;
