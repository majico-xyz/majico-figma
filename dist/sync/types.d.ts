export declare const FIGMA_SYNC_STATE_VERSION: 1;
export type FigmaSyncAssetKind = "design_tokens" | "markdown" | "image" | "video" | "logo" | "landing_preview";
export type FigmaSyncAction = "create" | "update" | "skip" | "delete";
export type FigmaSyncAssetManifestEntry = {
    assetId: string;
    kind: FigmaSyncAssetKind;
    contentHash: string;
    label: string;
    url?: string | null;
    excerpt?: string | null;
};
export type FigmaSyncLedgerEntry = {
    contentHash: string;
    figmaNodeId?: string | null;
    figmaVariableId?: string | null;
    syncedAt: string;
    kind: FigmaSyncAssetKind;
};
export type FigmaSyncStateJson = {
    version: typeof FIGMA_SYNC_STATE_VERSION;
    fileKey: string;
    lastSyncedAt: string;
    collectionId?: string;
    modeIds?: {
        light: string;
        dark: string;
    };
    variableIds?: Record<string, string>;
    assets: Record<string, FigmaSyncLedgerEntry>;
};
export type FigmaSyncPlanItem = {
    assetId: string;
    kind: FigmaSyncAssetKind;
    action: FigmaSyncAction;
    contentHash: string;
    label: string;
    url?: string | null;
    excerpt?: string | null;
    previousHash?: string | null;
    figmaNodeId?: string | null;
};
export type FigmaSyncPlan = {
    fileKey: string;
    items: FigmaSyncPlanItem[];
    summary: FigmaSyncSummary;
};
export type FigmaSyncSummary = {
    create: number;
    update: number;
    skip: number;
    delete: number;
    total: number;
};
export type FigmaMcpFetchKind = "get_brand_md" | "get_design_md" | "get_guidelines" | "get_logo_svg";
export type FigmaMcpSyncInstruction = {
    assetId: string;
    action: "create" | "update";
    kind: FigmaSyncAssetKind;
    label: string;
    tool: "use_figma" | "upload_assets" | "generate_figma_design";
    skillNames?: string[];
    fileKey: string;
    targetNodeId?: string | null;
    majicoFetch?: FigmaMcpFetchKind;
    url?: string | null;
    excerpt?: string | null;
    instruction: string;
    figmaNodeId?: string | null;
};
export type FigmaSyncApplyResult = {
    plan: FigmaSyncPlan;
    restApplied: string[];
    restErrors: Array<{
        assetId: string;
        error: string;
    }>;
    mcpInstructions: FigmaMcpSyncInstruction[];
    nextState: FigmaSyncStateJson;
    summaryText: string;
};
