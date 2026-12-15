import { describe, expect, it } from "vitest";

import { collectionPhotos, productPhotos } from "../../db/seed/photos-data.ts";
import { editorialPhotos } from "../content/editorial-photos";

/**
 * Every placeholder is inlined twice per image (the HTML and the RSC payload),
 * and a page can show dozens. Metadata such as an ICC profile once made them
 * 4–12 KB each and pushed the home page past 400 KB of placeholders alone.
 */
const MAX_CHARS = 600;

const all = [
  ...Object.values(productPhotos).flat(),
  ...Object.values(collectionPhotos),
  ...Object.values(editorialPhotos),
];

describe("blur placeholders", () => {
  it.each(all.map((photo) => [photo.id, photo.blurDataUrl] as const))("%s stays tiny", (_, url) => {
    expect(url.startsWith("data:image/")).toBe(true);
    expect(url.length).toBeLessThanOrEqual(MAX_CHARS);
  });
});
