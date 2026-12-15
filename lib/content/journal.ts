/**
 * The studio journal: a few short, static posts. Kept in code because they
 * change rarely and ship with the site; a CMS would be overkill for three.
 */
import type { Photo } from "../images/photos";
import { editorialPhotos } from "./editorial-photos";

export type JournalBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "quote"; text: string; cite: string };

export interface JournalPost {
  slug: string;
  title: string;
  excerpt: string;
  /** ISO date, Manila time. */
  publishedOn: string;
  photo: Photo;
  blocks: JournalBlock[];
}

export const journalPosts: JournalPost[] = [
  {
    slug: "nine-days-of-a-mug",
    title: "Nine days in the life of a mug",
    excerpt:
      "From a bag of clay to your kitchen shelf: every step our Everyday Mug goes through, and why we don't rush any of them.",
    publishedOn: "2026-10-18",
    photo: editorialPhotos.hands,
    blocks: [
      {
        type: "paragraph",
        text: "People are often surprised that a mug takes us more than a week. Most of that time the mug is simply waiting: for water to leave the clay, for the kiln to cool, for the glaze to settle. The hands-on work adds up to about forty minutes. The rest is patience.",
      },
      { type: "heading", text: "Days one and two: throwing and trimming" },
      {
        type: "paragraph",
        text: "We wedge the clay to push out air bubbles, then throw a batch of thirty cylinders on the wheel. They rest overnight under plastic until they are leather-hard, firm enough to hold their shape but soft enough to carve. The next morning each one goes back on the wheel upside down, and we trim the foot ring that keeps it steady on the table.",
      },
      { type: "heading", text: "Day three: handles" },
      {
        type: "paragraph",
        text: "Handles are pulled, not cut: a lump of clay is stretched with wet hands until it tapers, then bent into a loop and joined to the body. It is the step that decides how a mug feels, so it is also where most of our seconds come from. A handle that pulls away while drying is a mug we start again.",
      },
      { type: "heading", text: "Days four to six: drying and the first firing" },
      {
        type: "paragraph",
        text: "Mugs dry slowly on wooden boards, turned twice a day so the handle and body shrink together. Once bone-dry they go into the kiln for a bisque firing to about 1,000°C, which turns clay into ceramic that can no longer be softened with water.",
      },
      { type: "heading", text: "Days seven to nine: glaze and the final firing" },
      {
        type: "paragraph",
        text: "Each mug is dipped by hand, which is why the line where glaze meets raw clay is never quite level. The glaze firing climbs to 1,240°C over twelve hours, and the kiln takes another day to cool. We open it on the ninth morning, check every piece, and set aside anything with a crack, a pinhole or a wobble.",
      },
      {
        type: "quote",
        text: "The kiln always has the last word. We just try to give it good work to judge.",
        cite: "Ana Lim, studio lead",
      },
    ],
  },
  {
    slug: "four-glazes",
    title: "Ash, Chalk, Iron and Moss",
    excerpt:
      "Why we keep our glaze palette to four, how each one behaves in the kiln, and how to mix them on one table.",
    publishedOn: "2026-08-02",
    photo: editorialPhotos.glazes,
    blocks: [
      {
        type: "paragraph",
        text: "We could offer twenty glazes. We offer four, because every glaze we add is another set of tests, another bucket to keep mixed and another way for a set to stop matching. Four glazes that work together beat twenty that don't.",
      },
      { type: "heading", text: "Chalk" },
      {
        type: "paragraph",
        text: "A soft, satin white with a little warmth in it. Chalk is our quietest glaze and our best seller, and it is the one that shows food best. Where it thins over edges, the clay body shows through as a faint brown line.",
      },
      { type: "heading", text: "Ash" },
      {
        type: "paragraph",
        text: "A pale grey-green that breaks to speckled brown wherever the glaze pools. It comes from an old wood-ash recipe, adjusted so it behaves the same in an electric kiln. No two Ash pieces look alike.",
      },
      { type: "heading", text: "Iron" },
      {
        type: "paragraph",
        text: "A deep rust brown that turns almost black where it is thick. Iron is the glaze people pick for coffee cups and the one that hides tea stains best.",
      },
      { type: "heading", text: "Moss" },
      {
        type: "paragraph",
        text: "Our newest and most temperamental: a muted green that varies with every firing, from olive to sage. We make it in smaller batches, which is why it sells out first.",
      },
      {
        type: "paragraph",
        text: "If you are building a set, start with Chalk plates and bowls and bring in Ash, Iron or Moss for cups and serving pieces. The four were chosen to sit together, so there is no wrong mix.",
      },
    ],
  },
  {
    slug: "caring-for-stoneware-and-linen",
    title: "Looking after stoneware and linen",
    excerpt: "Both get better with use. A short guide to washing, storing and the few things worth avoiding.",
    publishedOn: "2026-05-24",
    photo: editorialPhotos.shelf,
    blocks: [
      {
        type: "paragraph",
        text: "We make things to be used every day, not kept for good. Stoneware and linen both reward that: glaze develops a soft sheen with handling, and linen gets softer with every wash. A few habits keep them that way for years.",
      },
      { type: "heading", text: "Stoneware" },
      {
        type: "paragraph",
        text: "Everything we glaze for the table is dishwasher and microwave safe. The one thing stoneware dislikes is a sudden change in temperature, so don't move a piece straight from the fridge into a hot oven, or pour boiling water into a cold mug on a winter morning. Warm it under the tap first.",
      },
      {
        type: "paragraph",
        text: "The raw clay foot on the base of each piece can pick up marks from the dishwasher rack. A quick scrub with a soft brush and baking soda lifts them. If a foot ever feels rough enough to scratch a table, rub it gently with fine sandpaper.",
      },
      { type: "heading", text: "Linen" },
      {
        type: "paragraph",
        text: "Wash linen cool, with similar colors and a mild detergent, and skip the fabric softener: it coats the fibers and makes them less absorbent. Tumble dry low or line dry. We like linen slightly creased, but if you iron, do it while it is still a little damp.",
      },
      {
        type: "paragraph",
        text: "Stains come out most easily while they are fresh. Rinse in cold water from the back of the fabric, then wash as normal. Avoid bleach, which weakens flax fibers over time.",
      },
      {
        type: "quote",
        text: "The best care advice for both is the same: use them. They are made for it.",
        cite: "Paolo Cruz, studio",
      },
    ],
  },
];

export function getJournalPost(slug: string): JournalPost | undefined {
  return journalPosts.find((post) => post.slug === slug);
}

export const journalDate = new Intl.DateTimeFormat("en-PH", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Manila",
});
