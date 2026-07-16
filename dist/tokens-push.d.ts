import type { ProjectDesignTokensJson } from "@majico-xyz/design-tokens";
export type FigmaColor = {
    r: number;
    g: number;
    b: number;
    a: number;
};
export type FigmaVariablesPushResult = {
    ok: true;
    collectionId?: string;
    variableCount: number;
    modeIds?: {
        light: string;
        dark: string;
    };
    variableIds?: Record<string, string>;
} | {
    ok: false;
    error: string;
    status?: number;
};
export type FigmaVariablesSyncIds = {
    collectionId: string;
    modeIds: {
        light: string;
        dark: string;
    };
    variableIds: Record<string, string>;
};
/** Parse #rgb or #rrggbb to Figma 0–1 RGBA. */
export declare function hexToFigmaColor(hex: string): FigmaColor;
/** Build Figma Variables POST body from compiled design tokens (initial CREATE). */
export declare function buildFigmaVariablesPayload(tokens: ProjectDesignTokensJson): Record<string, unknown>;
/**
 * Build UPDATE payload when sync ledger already has Figma variable IDs.
 * Figma Variables REST supports value updates; collection/mode IDs are reused.
 */
export declare function buildFigmaVariablesUpdatePayload(tokens: ProjectDesignTokensJson, existing: FigmaVariablesSyncIds): Record<string, unknown>;
/** Initial CREATE push — always creates a new Majico Brand collection. */
export declare function pushDesignTokensToFigma(input: {
    accessToken: string;
    fileKey: string;
    tokens: ProjectDesignTokensJson;
}): Promise<FigmaVariablesPushResult>;
/**
 * Incremental token sync — UPDATE when ledger IDs exist, otherwise CREATE.
 * Idempotent: unchanged hashes should be filtered by the sync planner before calling.
 */
export declare function syncDesignTokensToFigma(input: {
    accessToken: string;
    fileKey: string;
    tokens: ProjectDesignTokensJson;
    existingIds?: FigmaVariablesSyncIds | null;
}): Promise<FigmaVariablesPushResult>;
