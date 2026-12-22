import { contrastRatio } from "@/lib/design/contrast";
import { colors, type ColorToken } from "@/lib/design/tokens";

import { Section, Specimen } from "./section";

const colorGroups: { label: string; tokens: ColorToken[] }[] = [
  { label: "Surfaces", tokens: ["bg", "surface", "surface-muted", "border", "border-strong", "control"] },
  { label: "Ink", tokens: ["ink", "ink-muted", "ink-subtle"] },
  { label: "Accent", tokens: ["accent", "accent-hover", "accent-soft"] },
  {
    label: "Semantic",
    tokens: [
      "success",
      "success-soft",
      "warning",
      "warning-soft",
      "danger",
      "danger-soft",
      "info",
      "info-soft",
    ],
  },
];

const typeScale = [
  { token: "text-5xl", px: "44 → 80", sample: "Made slowly", display: true },
  { token: "text-4xl", px: "36 → 56", sample: "Spring glazes", display: true },
  { token: "text-3xl", px: "32 → 44", sample: "Tableware", display: true },
  { token: "text-2xl", px: "26 → 32", sample: "Ash glaze mug" },
  { token: "text-xl", px: "24", sample: "Order NC-10234" },
  { token: "text-lg", px: "20", sample: "Shipping address" },
  { token: "text-md", px: "18", sample: "Thrown by hand in small batches." },
  { token: "text-base", px: "16", sample: "Each piece varies slightly in glaze and size." },
  { token: "text-sm", px: "14", sample: "Dishwasher safe. Not for the microwave." },
  { token: "text-xs", px: "12", sample: "SKU NC-MUG-ASH-350" },
] as const;

const spacing = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];

export function Foundations() {
  return (
    <>
      <Section
        id="color"
        title="Color"
        description="Warm paper, near-black ink and one fired-clay accent for the single key action on a view. Ratios are measured against the page background."
      >
        <div className="flex flex-col gap-8">
          {colorGroups.map((group) => (
            <Specimen key={group.label} label={group.label}>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {group.tokens.map((token) => (
                  <li key={token} className="overflow-hidden rounded-md border border-border bg-surface">
                    <div className="h-16 border-b border-border" style={{ background: colors[token] }} />
                    <div className="flex flex-col gap-px p-3">
                      <span className="text-sm font-medium">{token}</span>
                      <span className="font-mono text-xs text-ink-muted">{colors[token]}</span>
                      <span className="font-mono text-xs text-ink-muted tabular">
                        {contrastRatio(colors[token], colors.bg).toFixed(2)}:1 on bg
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </Specimen>
          ))}
        </div>
      </Section>

      <Section
        id="type"
        title="Typography"
        description="Inter for clear, consistent headings and body copy; Geist Mono for SKUs, order numbers and figures in tables. Semibold headings establish hierarchy without decorative or cursive fonts."
      >
        <ul className="flex flex-col">
          {typeScale.map((row) => (
            <li
              key={row.token}
              className="grid items-baseline gap-2 border-b border-border py-4 md:grid-cols-[160px_1fr]"
            >
              <span className="font-mono text-xs text-ink-muted">
                {row.token} · {row.px}px
              </span>
              <span
                className={
                  "display" in row
                    ? `${row.token} font-display tracking-display`
                    : row.token === "text-xs"
                      ? `${row.token} font-mono`
                      : row.token
                }
              >
                {row.sample}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="spacing"
        title="Spacing, radius and elevation"
        description="A 4px base scale with ten steps. Borders separate surfaces; the one shadow is reserved for floating layers."
      >
        <div className="grid gap-12 lg:grid-cols-2">
          <Specimen label="Spacing scale (px)">
            <ul className="flex flex-col gap-2">
              {spacing.map((value) => (
                <li key={value} className="flex items-center gap-4">
                  <span className="w-12 font-mono text-xs text-ink-muted tabular">{value}</span>
                  <span className="h-3 rounded-xs bg-accent" style={{ width: value }} />
                </li>
              ))}
            </ul>
          </Specimen>
          <div className="flex flex-col gap-8">
            <Specimen label="Radius: xs 4 · sm 6 · md 10 · lg 16">
              <div className="flex flex-wrap gap-4">
                {(["rounded-xs", "rounded-sm", "rounded-md", "rounded-lg"] as const).map((radius) => (
                  <div
                    key={radius}
                    className={`flex size-24 items-end border border-border-strong bg-surface p-2 font-mono text-xs text-ink-muted ${radius}`}
                  >
                    {radius.replace("rounded-", "")}
                  </div>
                ))}
              </div>
            </Specimen>
            <Specimen label="Elevation: border vs shadow-float">
              <div className="flex flex-wrap gap-6">
                <div className="flex h-24 w-[160px] items-center justify-center rounded-md border border-border bg-surface text-sm text-ink-muted">
                  Card (border)
                </div>
                <div className="flex h-24 w-[160px] items-center justify-center rounded-lg border border-border bg-surface text-sm text-ink-muted shadow-float">
                  Popover (float)
                </div>
              </div>
            </Specimen>
          </div>
        </div>
      </Section>
    </>
  );
}
