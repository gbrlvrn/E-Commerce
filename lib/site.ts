/** Brand facts used across metadata, layout and copy. */
export const site = {
  name: "Nord & Clay",
  tagline: "Handmade ceramics and linen",
  description:
    "Nord & Clay is a small studio making stoneware, linen and objects for the home, thrown and sewn by hand in small batches.",
  email: "hello@nordandclay.studio",
  /** Defaults; the live values are in store_settings. */
  freeShippingThresholdCents: 350_000,
  flatShippingCents: 15_000,
} as const;

export const collections = [
  { slug: "tableware", name: "Tableware" },
  { slug: "vessels", name: "Vessels" },
  { slug: "linen", name: "Linen" },
  { slug: "objects", name: "Objects" },
] as const;

export const storefrontNav = [
  { href: "/shop", label: "Shop all" },
  ...collections.map((collection) => ({ href: `/shop/${collection.slug}`, label: collection.name })),
  { href: "/journal", label: "Journal" },
] as const;

export const footerNav = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All products" },
      ...collections.map((collection) => ({ href: `/shop/${collection.slug}`, label: collection.name })),
    ],
  },
  {
    title: "Studio",
    links: [
      { href: "/about", label: "About" },
      { href: "/journal", label: "Journal" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: "/shipping-returns", label: "Shipping & returns" },
      { href: "/account/orders", label: "Track an order" },
    ],
  },
] as const;
