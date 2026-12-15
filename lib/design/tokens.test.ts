import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { contrastRatio } from "./contrast";
import { colors, contrastPairings, minimumRatio } from "./tokens";

const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");

describe("design tokens", () => {
  it.each(Object.entries(colors))("--%s in globals.css matches tokens.ts", (name, hex) => {
    const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
    expect(match?.[1]?.toLowerCase()).toBe(hex.toLowerCase());
  });

  it.each(contrastPairings)("$fg on $bg meets WCAG AA for $requirement", ({ fg, bg, requirement }) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(minimumRatio[requirement]);
  });
});

describe("contrastRatio", () => {
  it("matches known reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#FFFFFF")).toBeCloseTo(4.54, 2);
  });
});
