import { describe, expect, it } from "vitest";
import { buildMcpInstruction } from "./apply.js";

describe("buildMcpInstruction", () => {
  it("returns structured MCP spec with sync-ack hint for logo", () => {
    const instruction = buildMcpInstruction({
      assetId: "logo",
      action: "update",
      kind: "logo",
      label: "Logo",
      fileKey: "file123",
      figmaNodeId: "node-1",
    });

    expect(instruction).toMatchObject({
      assetId: "logo",
      action: "update",
      kind: "logo",
      tool: "use_figma",
      skillNames: ["figma-use"],
      fileKey: "file123",
      majicoFetch: "get_logo_svg",
      figmaNodeId: "node-1",
    });
    expect(instruction.instruction).toContain("sync-ack");
    expect(instruction.instruction).toContain("get_logo_svg");
  });

  it("maps markdown assets to use_figma + majico fetch", () => {
    const instruction = buildMcpInstruction({
      assetId: "design_md",
      action: "create",
      kind: "markdown",
      label: "DESIGN.md",
      fileKey: "file123",
    });

    expect(instruction.tool).toBe("use_figma");
    expect(instruction.majicoFetch).toBe("get_design_md");
    expect(instruction.skillNames).toContain("figma-use");
  });
});
