import type { FigmaSyncAssetManifestEntry, FigmaSyncPlan, FigmaSyncStateJson, FigmaSyncSummary } from "./types.js";
export declare function formatSyncSummary(summary: FigmaSyncSummary): string;
/**
 * Compare manifest fingerprints to the persisted ledger.
 * Unchanged assets → skip; new → create; hash drift → update.
 */
export declare function diffSyncPlan(input: {
    fileKey: string;
    manifest: FigmaSyncAssetManifestEntry[];
    previousState?: FigmaSyncStateJson | null;
}): FigmaSyncPlan;
