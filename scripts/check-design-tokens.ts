/**
 * Guards the design system in source code. Tailwind silently ignores classes
 * that don't exist, so after the theme reset a class like `p-5` or `bg-slate-500`
 * would just render nothing. This script fails on:
 *   - spacing utilities outside the 4px scale (p-5, gap-7, mt-10, ...)
 *   - Tailwind's default palette colors (slate, gray, zinc, ...)
 *   - default type sizes and radii we don't define
 *   - arbitrary spacing values (p-[13px]) outside the scale
 *
 * Run with: node scripts/check-design-tokens.ts (part of `pnpm lint`)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const sourceDirs = ["app", "components", "features", "lib"];

const SCALE = new Set([
  "0",
  "px",
  "1",
  "2",
  "3",
  "4",
  "6",
  "8",
  "12",
  "16",
  "24",
  "32",
  "touch",
  "gutter",
  "header",
]);
const SCALE_PX = new Set([0, 1, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128]);

const spacingPrefixes = [
  "p",
  "px",
  "py",
  "pt",
  "pr",
  "pb",
  "pl",
  "ps",
  "pe",
  "m",
  "mx",
  "my",
  "mt",
  "mr",
  "mb",
  "ml",
  "ms",
  "me",
  "gap",
  "gap-x",
  "gap-y",
  "space-x",
  "space-y",
  "inset",
  "inset-x",
  "inset-y",
  "top",
  "right",
  "bottom",
  "left",
  "scroll-m",
  "scroll-p",
];
// Sizing utilities share the spacing scale but may use container keys (w-xs) and fractions.
const sizingPrefixes = ["w", "h", "size", "min-w", "min-h", "max-w", "max-h", "translate-x", "translate-y"];

const palette =
  /\b(?:bg|text|border|ring|fill|stroke|outline|from|to|via|divide|decoration|shadow|accent|caret)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?\b/;
const bannedBits = [
  {
    pattern: /\bbg-gradient-to-|\bbg-linear-to-|\bbg-radial|\bbg-conic/,
    message: "gradients are banned (design rule 4.2)",
  },
  { pattern: /\bbackdrop-blur/, message: "glassmorphism is banned (design rule 4.2)" },
  { pattern: /\brounded-(?:2xl|3xl|xl|none)\b/, message: "radius outside the token set (xs/sm/md/lg/full)" },
  { pattern: /\bshadow-(?:sm|md|lg|xl|2xl)\b/, message: "only shadow-float exists" },
];

const allowedSizingKeys = new Set([
  ...SCALE,
  "full",
  "screen",
  "dvh",
  "svh",
  "lvh",
  "auto",
  "min",
  "max",
  "fit",
  "prose",
  "content",
  "3xs",
  "2xs",
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl",
  "5xl",
  "6xl",
  "7xl",
]);

function* walk(dir: string): Generator<string> {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(tsx|ts)$/.test(entry) && !entry.endsWith(".test.ts") && !entry.endsWith(".test.tsx"))
      yield full;
  }
}

function checkClass(token: string): string | null {
  // Strip variants (md:, hover:, data-[...]:) and the negative/important markers.
  const base = token
    .replace(/^(?:[^:\s[\]]+(?:\[[^\]]*\])?:)+/, "")
    .replace(/^!|!$/g, "")
    .replace(/^-/, "");

  for (const prefix of [...spacingPrefixes, ...sizingPrefixes]) {
    if (!base.startsWith(`${prefix}-`)) continue;
    const value = base.slice(prefix.length + 1);
    if (!value || (value.includes("-") && !value.startsWith("["))) continue;
    const isSizing = sizingPrefixes.includes(prefix);

    if (value.startsWith("[") && value.endsWith("]")) {
      if (isSizing) return null; // explicit component sizes are allowed
      const px = /^\[(-?\d+)px\]$/.exec(value);
      if (px && !SCALE_PX.has(Math.abs(Number(px[1]))))
        return `arbitrary spacing ${value} is off the 4px scale`;
      return null;
    }
    if (value.startsWith("(")) return null; // CSS variable
    if (/^\d+\/\d+$/.test(value)) return null; // fractions
    if (/^\d+(\.\d+)?$/.test(value) || isSizing) {
      const allowed = isSizing ? allowedSizingKeys : SCALE;
      if (!allowed.has(value)) return `"${prefix}-${value}" is not on the spacing scale`;
    }
    return null;
  }
  return null;
}

const problems: string[] = [];

for (const dir of sourceDirs) {
  for (const file of walk(join(root, dir))) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      const where = `${relative(root, file)}:${index + 1}`;
      const paletteMatch = palette.exec(line);
      if (paletteMatch)
        problems.push(`${where}  "${paletteMatch[0]}" uses Tailwind's default palette; use a token`);
      for (const { pattern, message } of bannedBits) {
        const match = pattern.exec(line);
        if (match) problems.push(`${where}  "${match[0]}": ${message}`);
      }
      // Only inspect string literals, where class names live.
      for (const literal of line.match(/"[^"]*"|'[^']*'|`[^`]*`/g) ?? []) {
        for (const token of literal.slice(1, -1).split(/\s+/)) {
          const problem = checkClass(token);
          if (problem) problems.push(`${where}  ${problem}`);
        }
      }
    });
  }
}

if (problems.length > 0) {
  console.error(
    `Design token check failed (${problems.length}):\n${problems.map((p) => `  ${p}`).join("\n")}`,
  );
  process.exit(1);
}
console.log("Design token check passed.");
