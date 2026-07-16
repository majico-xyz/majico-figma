import { buildDesignTokensFromProject } from "@majico-xyz/design-tokens";
import { creativeSlotTitle } from "@majico-xyz/studio";
import { classifyFigmaAssetMediaType, markdownExcerpt, resolveLandingPreviewUrl, } from "@majico-xyz/studio";
import { hashContent, hashJson, hashUrl } from "./hash.js";
export const DESIGN_TOKENS_ASSET_ID = "design_tokens";
export const BRAND_MD_ASSET_ID = "brand_md";
export const DESIGN_MD_ASSET_ID = "design_md";
export const GUIDELINES_MD_ASSET_ID = "guidelines_md";
export const LOGO_ASSET_ID = "logo";
export const LANDING_PREVIEW_ASSET_ID = "landing_preview";
export function rasterAssetId(slotId) {
    return `asset:${slotId}`;
}
export function videoAssetId(slotId) {
    return `video:${slotId}`;
}
/** Build the current asset fingerprint list for incremental Figma sync. */
export function computeAssetManifest(input) {
    const entries = [];
    const project = input.project;
    const tokens = project.design_tokens_json != null
        ? project.design_tokens_json
        : buildDesignTokensFromProject(project);
    entries.push({
        assetId: DESIGN_TOKENS_ASSET_ID,
        kind: "design_tokens",
        contentHash: hashJson(tokens),
        label: "Design tokens",
    });
    if (input.markdown?.designMd?.trim()) {
        const md = input.markdown.designMd.trim();
        entries.push({
            assetId: DESIGN_MD_ASSET_ID,
            kind: "markdown",
            contentHash: hashContent(md),
            label: "DESIGN.md",
            excerpt: markdownExcerpt(md),
        });
    }
    if (input.markdown?.brandMd?.trim()) {
        const md = input.markdown.brandMd.trim();
        entries.push({
            assetId: BRAND_MD_ASSET_ID,
            kind: "markdown",
            contentHash: hashContent(md),
            label: "BRAND.md",
            excerpt: markdownExcerpt(md),
        });
    }
    if (input.markdown?.guidelines?.trim()) {
        const md = input.markdown.guidelines.trim();
        entries.push({
            assetId: GUIDELINES_MD_ASSET_ID,
            kind: "markdown",
            contentHash: hashContent(md),
            label: "Guidelines",
            excerpt: markdownExcerpt(md),
        });
    }
    const logoKey = project.logo_svg?.trim() || project.selected_logo_template_id?.trim() || "";
    if (logoKey) {
        entries.push({
            assetId: LOGO_ASSET_ID,
            kind: "logo",
            contentHash: hashContent(logoKey),
            label: "Logo",
        });
    }
    const landingUrl = resolveLandingPreviewUrl({
        appBaseUrl: input.apiBaseUrl,
        projectId: input.projectId,
        studioCanvas: project.studio_canvas,
    });
    entries.push({
        assetId: LANDING_PREVIEW_ASSET_ID,
        kind: "landing_preview",
        contentHash: hashUrl(landingUrl),
        label: "Landing preview",
        url: landingUrl,
    });
    for (const row of input.assets) {
        if (!row.url?.trim())
            continue;
        const slotId = row.slot_id;
        const mediaType = classifyFigmaAssetMediaType(slotId);
        const assetId = mediaType === "video" ? videoAssetId(slotId) : rasterAssetId(slotId);
        entries.push({
            assetId,
            kind: mediaType === "video" ? "video" : "image",
            contentHash: hashUrl(row.url.trim(), row.updated_at),
            label: creativeSlotTitle(slotId),
            url: row.url.trim(),
        });
    }
    return entries;
}
