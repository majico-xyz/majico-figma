import { describe, expect, it } from "vitest";
import { diffSyncPlan, formatSyncSummary } from "./diff.js";
import type { FigmaSyncAssetManifestEntry, FigmaSyncStateJson } from "./types.js";
import { FIGMA_SYNC_STATE_VERSION } from "./types.js";

const manifest: FigmaSyncAssetManifestEntry[] = [
  {
    assetId: "design_tokens",
    kind: "design_tokens",
    contentHash: "aaa",
    label: "Design tokens",
  },
  {
    assetId: "brand_md",
    kind: "markdown",
    contentHash: "bbb",
    label: "BRAND.md",
  },
  {
    assetId: "asset:hero",
    kind: "image",
    contentHash: "ccc",
    label: "Hero",
    url: "https://cdn.example/hero.png",
  },
];

const previousState: FigmaSyncStateJson = {
  version: FIGMA_SYNC_STATE_VERSION,
  fileKey: "file123",
  lastSyncedAt: "2026-01-01T00:00:00.000Z",
  assets: {
    design_tokens: {
      contentHash: "aaa",
      kind: "design_tokens",
      syncedAt: "2026-01-01T00:00:00.000Z",
    },
    brand_md: {
      contentHash: "old-bbb",
      kind: "markdown",
      syncedAt: "2026-01-01T00:00:00.000Z",
      figmaNodeId: "node-1",
    },
  },
};

describe("diffSyncPlan", () => {
  it("classifies new, changed, and unchanged assets", () => {
    const plan = diffSyncPlan({
      fileKey: "file123",
      manifest,
      previousState,
    });

    const byId = Object.fromEntries(
      plan.items.map((item) => [item.assetId, item.action])
    );
    expect(byId["design_tokens"]).toBe("skip");
    expect(byId["brand_md"]).toBe("update");
    expect(byId["asset:hero"]).toBe("create");
    expect(plan.summary).toEqual({
      create: 1,
      update: 1,
      skip: 1,
      delete: 0,
      total: 3,
    });
  });

  it("treats all manifest entries as create on first sync", () => {
    const plan = diffSyncPlan({
      fileKey: "file123",
      manifest,
      previousState: null,
    });
    expect(plan.items.every((item) => item.action === "create")).toBe(true);
    expect(plan.summary.create).toBe(3);
  });

  it("marks removed ledger entries as delete when fileKey matches", () => {
    const plan = diffSyncPlan({
      fileKey: "file123",
      manifest: [manifest[0]],
      previousState,
    });
    expect(plan.items.some((item) => item.action === "delete")).toBe(true);
  });

  it("formats human-readable summary", () => {
    const text = formatSyncSummary({
      create: 1,
      update: 2,
      skip: 5,
      delete: 0,
      total: 8,
    });
    expect(text).toBe("1 new, 2 updated, 5 unchanged");
  });
});
