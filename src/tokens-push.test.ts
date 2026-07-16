import { describe, expect, it } from "vitest";
import {
  buildFigmaVariablesPayload,
  buildFigmaVariablesUpdatePayload,
  hexToFigmaColor,
} from "./tokens-push.js";
import { buildDesignTokensFromProject } from "@majico-xyz/design-tokens";

describe("figma tokens-push", () => {
  it("hexToFigmaColor converts #rrggbb", () => {
    const c = hexToFigmaColor("#ff0000");
    expect(c.r).toBeCloseTo(1);
    expect(c.g).toBeCloseTo(0);
    expect(c.b).toBeCloseTo(0);
    expect(c.a).toBe(1);
  });

  it("buildFigmaVariablesPayload includes light/dark color variables", () => {
    const tokens = buildDesignTokensFromProject({
      primary_archetype: "creator",
      palette_tokens: {
        light: { bg: "#fff", accent: "#000", text: "#111", border: "#ccc" },
      },
    });
    const payload = buildFigmaVariablesPayload(tokens);
    expect(payload.variableCollections).toHaveLength(1);
    expect(payload.variables).toHaveLength(7);
    expect(payload.variableModeValues).toBeTruthy();
  });

  it("buildFigmaVariablesUpdatePayload uses UPDATE actions with existing IDs", () => {
    const tokens = buildDesignTokensFromProject({
      primary_archetype: "creator",
      palette_tokens: {
        light: { bg: "#fff", accent: "#000", text: "#111", border: "#ccc" },
      },
    });
    const payload = buildFigmaVariablesUpdatePayload(tokens, {
      collectionId: "VariableCollectionID:1",
      modeIds: { light: "ModeID:light", dark: "ModeID:dark" },
      variableIds: {
        bg: "VariableID:bg",
        bgMuted: "VariableID:bgMuted",
        text: "VariableID:text",
        textMuted: "VariableID:textMuted",
        accent: "VariableID:accent",
        accentOn: "VariableID:accentOn",
        border: "VariableID:border",
      },
    });
    const collections = payload.variableCollections as Array<{
      action: string;
    }>;
    const variables = payload.variables as Array<{ action: string }>;
    expect(collections[0]?.action).toBe("UPDATE");
    expect(variables.every((v) => v.action === "UPDATE")).toBe(true);
  });
});
