import { buildDesignTokensFromProject } from "@majico-xyz/design-tokens";
import {
  syncDesignTokensToFigma,
  type FigmaVariablesSyncIds,
} from "../tokens-push.js";
import {
  BRAND_MD_ASSET_ID,
  DESIGN_MD_ASSET_ID,
  DESIGN_TOKENS_ASSET_ID,
  GUIDELINES_MD_ASSET_ID,
  LOGO_ASSET_ID,
} from "./manifest.js";
import { formatSyncSummary } from "./diff.js";
import type {
  FigmaMcpFetchKind,
  FigmaMcpSyncInstruction,
  FigmaSyncApplyResult,
  FigmaSyncPlan,
  FigmaSyncStateJson,
} from "./types.js";
import { FIGMA_SYNC_STATE_VERSION } from "./types.js";

function majicoFetchForAsset(assetId: string): FigmaMcpFetchKind | undefined {
  switch (assetId) {
    case BRAND_MD_ASSET_ID:
      return "get_brand_md";
    case DESIGN_MD_ASSET_ID:
      return "get_design_md";
    case GUIDELINES_MD_ASSET_ID:
      return "get_guidelines";
    case LOGO_ASSET_ID:
      return "get_logo_svg";
    default:
      return undefined;
  }
}

/** Build structured MCP instruction for a sync plan item. */
export function buildMcpInstruction(item: {
  assetId: string;
  action: "create" | "update";
  kind: FigmaMcpSyncInstruction["kind"];
  label: string;
  fileKey: string;
  url?: string | null;
  excerpt?: string | null;
  figmaNodeId?: string | null;
}): FigmaMcpSyncInstruction {
  const targetNodeId = item.figmaNodeId ?? null;
  const majicoFetch = majicoFetchForAsset(item.assetId);
  const syncAckHint =
    "After completing this step, POST sync-ack with assetId, figmaNodeId, and contentHash.";

  if (item.kind === "landing_preview") {
    const instruction = `${item.action === "update" ? "Update" : "Import"} landing preview via generate_figma_design from ${item.url ?? "preview URL"}. ${syncAckHint}`;
    return {
      assetId: item.assetId,
      action: item.action,
      kind: item.kind,
      label: item.label,
      tool: "generate_figma_design",
      skillNames: ["figma-generate-design", "figma-use"],
      fileKey: item.fileKey,
      targetNodeId,
      url: item.url,
      excerpt: item.excerpt,
      instruction,
      figmaNodeId: item.figmaNodeId,
    };
  }

  if (item.kind === "image") {
    const instruction = `${item.action === "update" ? "Update" : "Upload"} ${item.label} via upload_assets${targetNodeId ? ` at node ${targetNodeId}` : ""}. ${syncAckHint}`;
    return {
      assetId: item.assetId,
      action: item.action,
      kind: item.kind,
      label: item.label,
      tool: "upload_assets",
      fileKey: item.fileKey,
      targetNodeId,
      url: item.url,
      excerpt: item.excerpt,
      instruction,
      figmaNodeId: item.figmaNodeId,
    };
  }

  if (
    item.kind === "markdown" ||
    item.kind === "logo" ||
    item.kind === "video"
  ) {
    const verb = item.action === "update" ? "Update" : "Import";
    let detail = "";
    if (item.kind === "video") {
      detail = `${verb} video link node for ${item.label}${item.url ? ` (${item.url})` : ""}`;
    } else if (majicoFetch) {
      detail = `${verb} ${item.label} via use_figma + ${majicoFetch}${targetNodeId ? ` at node ${targetNodeId}` : ""}`;
    } else {
      detail = `${verb} ${item.label} via use_figma`;
    }
    const instruction = `${detail}. ${syncAckHint}`;
    return {
      assetId: item.assetId,
      action: item.action,
      kind: item.kind,
      label: item.label,
      tool: "use_figma",
      skillNames: ["figma-use"],
      fileKey: item.fileKey,
      targetNodeId,
      majicoFetch,
      url: item.url,
      excerpt: item.excerpt,
      instruction,
      figmaNodeId: item.figmaNodeId,
    };
  }

  const instruction = `${item.action === "update" ? "Update" : "Import"} ${item.label}. ${syncAckHint}`;
  return {
    assetId: item.assetId,
    action: item.action,
    kind: item.kind,
    label: item.label,
    tool: "use_figma",
    skillNames: ["figma-use"],
    fileKey: item.fileKey,
    targetNodeId,
    url: item.url,
    excerpt: item.excerpt,
    instruction,
    figmaNodeId: item.figmaNodeId,
  };
}

function emptyState(fileKey: string): FigmaSyncStateJson {
  return {
    version: FIGMA_SYNC_STATE_VERSION,
    fileKey,
    lastSyncedAt: new Date(0).toISOString(),
    assets: {},
  };
}

/**
 * Apply a sync plan: REST for design tokens; MCP instructions for raster/markdown/video.
 * Image node UPDATE is not available via Figma REST — agents must use MCP upload_assets.
 */
export async function applySyncPlan(input: {
  plan: FigmaSyncPlan;
  previousState?: FigmaSyncStateJson | null;
  accessToken?: string | null;
  tokens?: ReturnType<typeof buildDesignTokensFromProject> | null;
}): Promise<FigmaSyncApplyResult> {
  const now = new Date().toISOString();
  const base = input.previousState ?? emptyState(input.plan.fileKey);
  const nextState: FigmaSyncStateJson = {
    ...base,
    version: FIGMA_SYNC_STATE_VERSION,
    fileKey: input.plan.fileKey,
    lastSyncedAt: now,
    assets: { ...base.assets },
  };

  const restApplied: string[] = [];
  const restErrors: Array<{ assetId: string; error: string }> = [];
  const mcpInstructions: FigmaMcpSyncInstruction[] = [];

  const existingIds: FigmaVariablesSyncIds | null =
    base.collectionId &&
    base.modeIds?.light &&
    base.modeIds?.dark &&
    base.variableIds &&
    Object.keys(base.variableIds).length > 0
      ? {
          collectionId: base.collectionId,
          modeIds: base.modeIds,
          variableIds: base.variableIds,
        }
      : null;

  for (const item of input.plan.items) {
    if (item.action === "skip") continue;

    if (item.action === "delete") {
      delete nextState.assets[item.assetId];
      continue;
    }

    if (item.assetId === DESIGN_TOKENS_ASSET_ID) {
      if (!input.accessToken || !input.tokens) {
        restErrors.push({
          assetId: item.assetId,
          error:
            "Figma OAuth token missing — connect at Account → Integrations",
        });
        continue;
      }

      const push = await syncDesignTokensToFigma({
        accessToken: input.accessToken,
        fileKey: input.plan.fileKey,
        tokens: input.tokens,
        existingIds: item.action === "update" ? existingIds : null,
      });

      if (!push.ok) {
        restErrors.push({ assetId: item.assetId, error: push.error });
        continue;
      }

      if (push.collectionId) nextState.collectionId = push.collectionId;
      if (push.modeIds) nextState.modeIds = push.modeIds;
      if (push.variableIds) nextState.variableIds = push.variableIds;

      nextState.assets[item.assetId] = {
        contentHash: item.contentHash,
        syncedAt: now,
        kind: item.kind,
      };
      restApplied.push(item.assetId);
      continue;
    }

    mcpInstructions.push(
      buildMcpInstruction({
        assetId: item.assetId,
        action: item.action,
        kind: item.kind,
        label: item.label,
        fileKey: input.plan.fileKey,
        url: item.url,
        excerpt: item.excerpt,
        figmaNodeId: item.figmaNodeId,
      })
    );

    nextState.assets[item.assetId] = {
      contentHash: item.contentHash,
      syncedAt: now,
      kind: item.kind,
      figmaNodeId: item.figmaNodeId ?? null,
    };
  }

  return {
    plan: input.plan,
    restApplied,
    restErrors,
    mcpInstructions,
    nextState,
    summaryText: formatSyncSummary(input.plan.summary),
  };
}
