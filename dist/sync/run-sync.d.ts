import type { SupabaseClient } from "@supabase/supabase-js";
import type { FigmaSyncApplyResult, FigmaSyncStateJson } from "./types.js";
export type RunFigmaProjectSyncResult = FigmaSyncApplyResult & {
    agentPrompt: string;
};
export declare function parseFigmaSyncState(raw: unknown, fileKey: string): FigmaSyncStateJson | null;
export declare function buildFigmaSyncAgentPrompt(result: RunFigmaProjectSyncResult): string;
export declare function runFigmaProjectSync(supabase: SupabaseClient, opts: {
    projectId: string;
    fileKey: string;
    apiBaseUrl: string;
    accessToken?: string | null;
    flowId?: string | null;
    pushAll?: boolean;
}): Promise<RunFigmaProjectSyncResult | null>;
