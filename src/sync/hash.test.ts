import { describe, expect, it } from "vitest";
import { hashContent, hashJson, hashUrl } from "./hash.js";

describe("figma sync hash", () => {
  it("hashContent is stable for the same input", () => {
    expect(hashContent("hello")).toBe(hashContent("hello"));
    expect(hashContent("hello")).not.toBe(hashContent("world"));
  });

  it("hashJson is stable regardless of key order", () => {
    expect(hashJson({ a: 1, b: 2 })).toBe(hashJson({ b: 2, a: 1 }));
  });

  it("hashUrl incorporates updatedAt when provided", () => {
    const base = hashUrl("https://cdn.example/hero.png");
    const withStamp = hashUrl("https://cdn.example/hero.png", "2026-01-01");
    expect(base).not.toBe(withStamp);
    expect(hashUrl("https://cdn.example/hero.png", "2026-01-01")).toBe(
      withStamp
    );
  });
});
