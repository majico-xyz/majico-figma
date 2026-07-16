import { readAssetDepsFromProject } from "@majico-xyz/studio";
import { filterPlanToStaleForFlow } from "@majico-xyz/studio";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildDesignTokensFromProject } from "@majico-xyz/design-tokens";
import { loadFigmaAssetHandoff } from "@majico-xyz/studio";
import { listProjectAssets } from "@majico-xyz/project-assets";
import { applySyncPlan } from "./apply.js";
import { diffSyncPlan } from "./diff.js";
import { computeAssetManifest } from "./manifest.js";
import type { FigmaSyncApplyResult, FigmaSyncStateJson } from "./types.js";
import { FIGMA_SYNC_STATE_VERSION } from "./types.js";

export type RunFigmaProjectSyncResult = FigmaSyncApplyResult & {
  agentPrompt: string;
};

export function parseFigmaSyncState(
  raw: unknown,
  fileKey: string
): FigmaSyncStateJson | null {
  if (!raw || typeof raw !== "object") return null;
  const state = raw as FigmaSyncStateJson;
  if (state.version !== FIGMA_SYNC_STATE_VERSION) return null;
  if (state.fileKey !== fileKey) return null;
  if (!state.assets || typeof state.assets !== "object") return null;
  return state;
}

export function buildFigmaSyncAgentPrompt(
  result: RunFigmaProjectSyncResult
): string {
  const pending = result.mcpInstructions;
  const instructionLines =
    pending.length > 0
      ? pending
          .map((item, index) => `${index + 1}. ${item.instruction}`)
          .join("\n")
      : "No MCP follow-up required — all assets are current in Figma.";

  const restNote =
    result.restApplied.length > 0
      ? `REST sync applied: ${result.restApplied.join(", ")}.`
      : result.restErrors.length > 0
        ? `REST sync issues: ${result.restErrors.map((e) => `${e.assetId}: ${e.error}`).join("; ")}.`
        : "";

  return [
    `Incremental Figma sync for project (file ${result.plan.fileKey}).`,
    `Summary: ${result.summaryText}.`,
    restNote,
    "",
    pending.length > 0
      ? "Execute only these MCP steps (skip unchanged assets):"
      : "",
    instructionLines,
    "",
    "Do not re-import assets that were skipped as unchanged.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function runFigmaProjectSync(
  supabase: SupabaseClient,
  opts: {
    projectId: string;
    fileKey: string;
    apiBaseUrl: string;
    accessToken?: string | null;
    flowId?: string | null;
    pushAll?: boolean;
  }
): Promise<RunFigmaProjectSyncResult | null> {
  const { projectId, fileKey, apiBaseUrl } = opts;

  const { data: project, error } = await supabase
    .from("projects")
    .select(
      "design_tokens_json, heading_font, body_font, logo_svg, selected_logo_template_id, figma_variables_file_key, studio_canvas, palette_tokens, primary_archetype, figma_sync_json, asset_deps_json"
    )
    .eq("id", projectId)
    .single();
  if (error || !project) return null;

  const handoff = await loadFigmaAssetHandoff(supabase, {
    projectId,
    apiBaseUrl,
    kind: "landing-assets",
  });
  if (!handoff) return null;

  const assetRows = await listProjectAssets(supabase, projectId);
  const manifest = computeAssetManifest({
    projectId,
    productName: handoff.manifest.productName,
    project: project as Record<string, unknown>,
    assets: assetRows.map((row) => ({
      slot_id: row.slot_id,
      url: row.url,
      updated_at: row.updated_at,
    })),
    markdown: handoff.markdownContent ?? {
      designMd: null,
      brandMd: null,
      guidelines: null,
    },
    apiBaseUrl,
  });

  const previousState = parseFigmaSyncState(
    (project as { figma_sync_json?: unknown }).figma_sync_json,
    fileKey
  );

  const plan = diffSyncPlan({
    fileKey,
    manifest,
    previousState,
  });

  const filteredPlan =
    !opts.pushAll && opts.flowId?.trim()
      ? filterPlanToStaleForFlow(
          plan,
          readAssetDepsFromProject(project as { asset_deps_json?: unknown }),
          opts.flowId.trim()
        )
      : plan;

  const row = project as Record<string, unknown>;
  const tokens =
    row.design_tokens_json != null
      ? (row.design_tokens_json as ReturnType<
          typeof buildDesignTokensFromProject
        >)
      : buildDesignTokensFromProject(row);

  const applyResult = await applySyncPlan({
    plan: filteredPlan,
    previousState,
    accessToken: opts.accessToken,
    tokens,
  });

  await supabase
    .from("projects")
    .update({
      figma_sync_json: applyResult.nextState,
      figma_variables_file_key: fileKey,
    })
    .eq("id", projectId);

  const fullResult: RunFigmaProjectSyncResult = {
    ...applyResult,
    agentPrompt: "",
  };
  fullResult.agentPrompt = buildFigmaSyncAgentPrompt(fullResult);
  return fullResult;
}
