import type {
  FigmaSyncAssetManifestEntry,
  FigmaSyncPlan,
  FigmaSyncPlanItem,
  FigmaSyncStateJson,
  FigmaSyncSummary,
} from "./types.js";

function summarize(items: FigmaSyncPlanItem[]): FigmaSyncSummary {
  const summary: FigmaSyncSummary = {
    create: 0,
    update: 0,
    skip: 0,
    delete: 0,
    total: items.length,
  };
  for (const item of items) {
    summary[item.action] += 1;
  }
  return summary;
}

export function formatSyncSummary(summary: FigmaSyncSummary): string {
  const parts: string[] = [];
  if (summary.create > 0) parts.push(`${summary.create} new`);
  if (summary.update > 0) parts.push(`${summary.update} updated`);
  if (summary.skip > 0) parts.push(`${summary.skip} unchanged`);
  if (summary.delete > 0) parts.push(`${summary.delete} removed`);
  return parts.length > 0 ? parts.join(", ") : "no assets";
}

/**
 * Compare manifest fingerprints to the persisted ledger.
 * Unchanged assets → skip; new → create; hash drift → update.
 */
export function diffSyncPlan(input: {
  fileKey: string;
  manifest: FigmaSyncAssetManifestEntry[];
  previousState?: FigmaSyncStateJson | null;
}): FigmaSyncPlan {
  const previous = input.previousState;
  const ledger = previous?.assets ?? {};
  const manifestIds = new Set(input.manifest.map((entry) => entry.assetId));
  const items: FigmaSyncPlanItem[] = [];

  for (const entry of input.manifest) {
    const prior = ledger[entry.assetId];
    let action: FigmaSyncPlanItem["action"] = "create";
    if (prior) {
      action = prior.contentHash === entry.contentHash ? "skip" : "update";
    }
    items.push({
      assetId: entry.assetId,
      kind: entry.kind,
      action,
      contentHash: entry.contentHash,
      label: entry.label,
      url: entry.url,
      excerpt: entry.excerpt,
      previousHash: prior?.contentHash ?? null,
      figmaNodeId: prior?.figmaNodeId ?? null,
    });
  }

  if (previous?.fileKey === input.fileKey) {
    for (const assetId of Object.keys(ledger)) {
      if (!manifestIds.has(assetId)) {
        items.push({
          assetId,
          kind: ledger[assetId].kind,
          action: "delete",
          contentHash: ledger[assetId].contentHash,
          label: assetId,
          previousHash: ledger[assetId].contentHash,
          figmaNodeId: ledger[assetId].figmaNodeId ?? null,
        });
      }
    }
  }

  return {
    fileKey: input.fileKey,
    items,
    summary: summarize(items),
  };
}
