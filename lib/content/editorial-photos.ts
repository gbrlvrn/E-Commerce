/**
 * Editorial photography for the home page, journal and about page, from
 * Unsplash under the Unsplash License. Credits are in CREDITS.md.
 */
import type { Photo } from "../images/photos.ts";

export const editorialPhotos = {
  hero: {
    id: "1740329362227-45c2f46a1f66",
    photographer: "Caroline Badran",
    username: "___atmos",
    alt: "A table covered with handmade pottery in many shapes",
    blurDataUrl:
      "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADQAQCdASoKAAwAAsBMJQBOgCFk80gcAAD9URnaH7MIcr0cfkc+GiE7xBO31qYuIihLnEBXc/8YTHdpV6Z+AAAA",
  },
  studio: {
    id: "1595351298020-038700609878",
    photographer: "Taylor Heery",
    username: "taylorheeryphoto",
    alt: "A potter shaping clay on a spinning wheel",
    blurDataUrl:
      "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAADQAQCdASoKAAwAAsBMJZQCdADyajFnAAD+uEYHPfRAg1KO2Gmbxe0v6ReE3IzchwglO+dXr9TC4yFz15DarH5OMNzD/Zz3+7505/24k/tfihc00OAAAA==",
  },
  glazes: {
    id: "1771523351104-03d9c2cc347c",
    photographer: "Tuan Nguyen",
    username: "tuan0_12",
    alt: "Bowls of glaze and pigment on a studio table",
    blurDataUrl:
      "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoKAAwAAsBMJQBOgB6JbsKZqgAA/qxpjzXPd1ngUe+WbPvDrxy9KfRGXTY1eYK7a/+yj/IhPKNETjMGpsh2UBAWoJyAAA==",
  },
  hands: {
    id: "1771523350747-638a89667c8f",
    photographer: "Tuan Nguyen",
    username: "tuan0_12",
    alt: "Clay-covered hands shaping a pot",
    blurDataUrl:
      "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoKAAwAAsBMJQBOgBuufEc4qqAA/NScznndhJk6/37qXsaTLxgPZVFvh29QUo8CCW9Q17kCsiAkalYuEt7zdXgA",
  },
  shelf: {
    id: "1610206349499-c932c3b3aacb",
    photographer: "Manki Kim",
    username: "kimdonkey",
    alt: "White teacup on a wooden shelf",
    blurDataUrl:
      "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAAAQAgCdASoKAAwAAsBMJZwAAwBTPdygqtAAAP7FyvO/fdg7pBK9aQMH/wZcvraz1fEAASypBfm0DgwLDhyAZIh0xxlP3zmxro+oJeAA",
  },
} satisfies Record<string, Photo>;
