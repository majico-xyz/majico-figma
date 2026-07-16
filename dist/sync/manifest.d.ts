import { type FigmaAssetHandoffProjectRow } from "@majico-xyz/studio";
import type { FigmaSyncAssetManifestEntry } from "./types.js";
export declare const DESIGN_TOKENS_ASSET_ID = "design_tokens";
export declare const BRAND_MD_ASSET_ID = "brand_md";
export declare const DESIGN_MD_ASSET_ID = "design_md";
export declare const GUIDELINES_MD_ASSET_ID = "guidelines_md";
export declare const LOGO_ASSET_ID = "logo";
export declare const LANDING_PREVIEW_ASSET_ID = "landing_preview";
export declare function rasterAssetId(slotId: string): string;
export declare function videoAssetId(slotId: string): string;
export type ComputeAssetManifestInput = {
    projectId: string;
    productName: string;
    project: FigmaAssetHandoffProjectRow;
    assets: Array<{
        slot_id: string;
        url: string;
        updated_at?: string | null;
    }>;
    markdown?: {
        designMd?: string | null;
        brandMd?: string | null;
        guidelines?: string | null;
    };
    apiBaseUrl: string;
};
/** Build the current asset fingerprint list for incremental Figma sync. */
export declare function computeAssetManifest(input: ComputeAssetManifestInput): FigmaSyncAssetManifestEntry[];
