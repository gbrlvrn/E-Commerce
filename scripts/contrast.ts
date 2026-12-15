/**
 * Prints the WCAG contrast table for every token pairing and rewrites the
 * table in docs/design-system.md between the CONTRAST markers.
 *
 * Run with: pnpm contrast
 * Exits with code 1 if any pairing fails its requirement.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { format, resolveConfig } from "prettier";

import { contrastRatio } from "../lib/design/contrast.ts";
import { colors, contrastPairings, minimumRatio } from "../lib/design/tokens.ts";

const rows = contrastPairings.map((pairing) => {
  const ratio = contrastRatio(colors[pairing.fg], colors[pairing.bg]);
  const required = minimumRatio[pairing.requirement];
  return { ...pairing, ratio, required, pass: ratio >= required };
});

const header =
  "| Foreground | Background | Ratio | Needs | Result | Used for |\n" + "|---|---|---:|---:|---|---|";
const body = rows
  .map(
    (row) =>
      `| \`${row.fg}\` ${colors[row.fg]} | \`${row.bg}\` ${colors[row.bg]} | ${row.ratio.toFixed(2)}:1 | ${row.required}:1 | ${row.pass ? "Pass" : "**Fail**"} | ${row.usage} |`,
  )
  .join("\n");
const table = `${header}\n${body}`;

console.log(table);

const docPath = fileURLToPath(new URL("../docs/design-system.md", import.meta.url));
const start = "<!-- CONTRAST:START -->";
const end = "<!-- CONTRAST:END -->";
try {
  const doc = readFileSync(docPath, "utf8");
  const from = doc.indexOf(start);
  const to = doc.indexOf(end);
  if (from !== -1 && to > from) {
    const next = `${doc.slice(0, from + start.length)}\n\n${table}\n\n${doc.slice(to)}`;
    // Format like the rest of the repo, so running this never leaves a Prettier diff behind.
    const options = (await resolveConfig(docPath)) ?? {};
    writeFileSync(docPath, await format(next, { ...options, filepath: docPath }));
    console.log("\nUpdated docs/design-system.md");
  }
} catch {
  console.log("\ndocs/design-system.md not found; table printed only.");
}

const failures = rows.filter((row) => !row.pass);
if (failures.length > 0) {
  console.error(`\n${failures.length} pairing(s) fail WCAG 2.2 AA.`);
  process.exit(1);
}
