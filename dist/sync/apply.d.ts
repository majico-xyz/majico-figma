import { buildDesignTokensFromProject } from "@majico-xyz/design-tokens";
import type { FigmaMcpSyncInstruction, FigmaSyncApplyResult, FigmaSyncPlan, FigmaSyncStateJson } from "./types.js";
/** Build structured MCP instruction for a sync plan item. */
export declare function buildMcpInstruction(item: {
    assetId: string;
    action: "create" | "update";
    kind: FigmaMcpSyncInstruction["kind"];
    label: string;
    fileKey: string;
    url?: string | null;
    excerpt?: string | null;
    figmaNodeId?: string | null;
}): FigmaMcpSyncInstruction;
/**
 * Apply a sync plan: REST for design tokens; MCP instructions for raster/markdown/video.
 * Image node UPDATE is not available via Figma REST — agents must use MCP upload_assets.
 */
export declare function applySyncPlan(input: {
    plan: FigmaSyncPlan;
    previousState?: FigmaSyncStateJson | null;
    accessToken?: string | null;
    tokens?: ReturnType<typeof buildDesignTokensFromProject> | null;
}): Promise<FigmaSyncApplyResult>;
