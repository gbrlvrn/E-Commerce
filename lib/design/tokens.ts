/**
 * Design tokens: the single source of truth for color values in TypeScript.
 *
 * `app/globals.css` declares the same values as CSS custom properties.
 * `lib/design/tokens.test.ts` fails if the two drift apart, and
 * `scripts/contrast.ts` checks every pairing below against WCAG 2.2 AA.
 */

export const colors = {
  bg: "#F7F5F0",
  surface: "#FFFFFF",
  "surface-muted": "#EFECE5",
  border: "#E2DED5",
  "border-strong": "#CFC9BD",
  /** Form control outlines: must reach 3:1 against surfaces (WCAG 1.4.11). */
  control: "#8A857B",
  ink: "#161513",
  "ink-muted": "#5E5A52",
  "ink-subtle": "#6E6A62",
  accent: "#B5532E",
  "accent-hover": "#9C4626",
  "accent-fg": "#FFFFFF",
  "accent-soft": "#F4E4DC",
  success: "#2F6B4F",
  "success-soft": "#E3F0E8",
  warning: "#8A5F10",
  "warning-soft": "#F7EED8",
  danger: "#B42318",
  "danger-soft": "#FBE7E5",
  info: "#2B5B84",
  "info-soft": "#E2ECF5",
} as const;

export type ColorToken = keyof typeof colors;

export type ContrastRequirement = "text" | "large-text" | "ui";

export interface ContrastPairing {
  fg: ColorToken;
  bg: ColorToken;
  requirement: ContrastRequirement;
  usage: string;
}

/** Minimum ratios from WCAG 2.2: 1.4.3 (text) and 1.4.11 (non-text UI). */
export const minimumRatio: Record<ContrastRequirement, number> = {
  text: 4.5,
  "large-text": 3,
  ui: 3,
};

/** Every foreground/background pairing the UI actually uses. */
export const contrastPairings: ContrastPairing[] = [
  { fg: "ink", bg: "bg", requirement: "text", usage: "Body text on page" },
  { fg: "ink", bg: "surface", requirement: "text", usage: "Body text on cards" },
  { fg: "ink", bg: "surface-muted", requirement: "text", usage: "Text on muted sections" },
  { fg: "ink-muted", bg: "bg", requirement: "text", usage: "Secondary text on page" },
  { fg: "ink-muted", bg: "surface", requirement: "text", usage: "Secondary text on cards" },
  { fg: "ink-muted", bg: "surface-muted", requirement: "text", usage: "Secondary text on muted" },
  { fg: "ink-subtle", bg: "bg", requirement: "text", usage: "Placeholders, meta on page" },
  { fg: "ink-subtle", bg: "surface", requirement: "text", usage: "Placeholders in inputs" },
  { fg: "surface", bg: "ink", requirement: "text", usage: "Primary button label" },
  { fg: "accent-fg", bg: "accent", requirement: "text", usage: "Accent button label" },
  { fg: "accent-fg", bg: "accent-hover", requirement: "text", usage: "Accent button hover" },
  { fg: "accent", bg: "bg", requirement: "text", usage: "Accent links on page" },
  { fg: "accent", bg: "surface", requirement: "text", usage: "Accent links on cards" },
  { fg: "accent", bg: "bg", requirement: "ui", usage: "Focus ring on page" },
  { fg: "ink", bg: "accent-soft", requirement: "text", usage: "Selected chip, Shipped badge" },
  { fg: "success", bg: "success-soft", requirement: "text", usage: "Delivered badge" },
  { fg: "warning", bg: "warning-soft", requirement: "text", usage: "Pending badge" },
  { fg: "danger", bg: "danger-soft", requirement: "text", usage: "Cancelled badge, error alert" },
  { fg: "info", bg: "info-soft", requirement: "text", usage: "Paid badge, info alert" },
  { fg: "danger", bg: "surface", requirement: "text", usage: "Field error text" },
  { fg: "danger", bg: "bg", requirement: "text", usage: "Field error text on page" },
  { fg: "success", bg: "surface", requirement: "text", usage: "Success message" },
  { fg: "control", bg: "surface", requirement: "ui", usage: "Input, checkbox, radio outline" },
  { fg: "control", bg: "bg", requirement: "ui", usage: "Control outline on page" },
];
