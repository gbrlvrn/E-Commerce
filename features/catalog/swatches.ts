/**
 * Glaze and fabric colors for swatches. These are product colors (content),
 * not UI tokens: they show what a glaze looks like and never carry meaning on
 * their own, since every swatch is labelled with its name.
 */
const swatches: Record<string, string> = {
  ash: "#A8A39A",
  chalk: "#EEEAE1",
  iron: "#6B4A3A",
  moss: "#6F7458",
  charcoal: "#3B3A38",
  oat: "#D9CDB8",
  rust: "#A5532F",
};

/** Swatch color for a color slug, or a neutral fallback for colors added later in the admin. */
export function swatchColor(slug: string): string {
  return swatches[slug] ?? "#CFC9BD";
}
