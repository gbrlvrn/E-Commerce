/**
 * Review copy for the seed, grouped by collection and rating. Written to read
 * like real customers: specific, uneven, sometimes critical.
 */

export interface ReviewTemplate {
  title: string;
  body: string;
}

type Band = "great" | "good" | "mixed" | "poor";

export const reviewTemplates: Record<string, Record<Band, ReviewTemplate[]>> = {
  tableware: {
    great: [
      {
        title: "Our new everyday set",
        body: "We replaced our mismatched plates with these and use them for every meal now. The glaze looks different in morning light and at dinner, which I didn't expect to love as much as I do.",
      },
      {
        title: "Heavier than it looks, in a good way",
        body: "Solid in the hand and hasn't chipped after three months of daily use and the dishwasher. My partner keeps 'borrowing' mine.",
      },
      {
        title: "Perfect size",
        body: "Exactly the size I wanted for rice and ulam. Not too big, not too small, and it stacks neatly in a narrow cabinet.",
      },
      {
        title: "Bought two more",
        body: "Ordered one to try and came back for two more within a week. Packaging was careful, lots of paper and no plastic.",
      },
      {
        title: "Beautiful glaze",
        body: "The speckles in the glaze are lovely up close. Each one in my set is a little different, which makes the table feel less uniform.",
      },
    ],
    good: [
      {
        title: "Lovely, slightly smaller than expected",
        body: "Really nice quality and the glaze is beautiful. It's a touch smaller than I pictured, so check the dimensions if you like big portions.",
      },
      {
        title: "Great, but ships slowly to Cebu",
        body: "The piece itself is great. Delivery took about a week to Cebu, which was longer than I hoped, but it arrived perfectly wrapped.",
      },
    ],
    mixed: [
      {
        title: "Nice but shows marks",
        body: "Looks great but the matte glaze picks up grey marks from cutlery. They come off with baking soda, but it's something to know.",
      },
    ],
    poor: [
      {
        title: "Arrived chipped",
        body: "Mine arrived with a small chip on the rim. Customer service replaced it quickly, but it was disappointing to open.",
      },
    ],
  },
  vessels: {
    great: [
      {
        title: "Makes a single stem look intentional",
        body: "I put one sprig of jasmine from the garden in it and it looks like a styled photo. Holds water with no leaks.",
      },
      {
        title: "A centrepiece on its own",
        body: "Even empty it looks good on the shelf. The glaze pools in the ribs and changes colour through the day.",
      },
      {
        title: "Gift that landed",
        body: "Bought this as a housewarming gift and my friend messaged me the same night asking where it was from.",
      },
      {
        title: "Lid fits perfectly",
        body: "The lid sits snugly, which matters with the humidity here. My coffee beans stay fresh and the ants stay out.",
      },
    ],
    good: [
      {
        title: "Beautiful, a bit heavy",
        body: "Gorgeous colour and very well made. It's heavier than I expected once it's full of water, so I keep it in one spot.",
      },
      {
        title: "Lovely shape",
        body: "Love the shape and the hand-thrown lines. The opening is narrower than it looked in photos, so it suits thin stems best.",
      },
    ],
    mixed: [
      {
        title: "Colour different from photos",
        body: "Well made, but the Iron glaze came out more brown than black on mine. Still nice, just not what I expected.",
      },
    ],
    poor: [
      {
        title: "Wobbles a little",
        body: "The base isn't completely flat on mine, so it rocks slightly on a glass table. Fine on wood.",
      },
    ],
  },
  linen: {
    great: [
      {
        title: "Softer after every wash",
        body: "Soft straight out of the box and even softer after a few washes. The colour hasn't faded at all.",
      },
      {
        title: "Worth it",
        body: "Expensive for napkins, but they make even a weeknight dinner feel nice and they've held up to a lot of sinigang.",
      },
      {
        title: "Good weight",
        body: "Heavier linen than others I've bought, so it drapes properly instead of floating around. No ironing needed for me.",
      },
      {
        title: "Best apron I've owned",
        body: "The crossed straps make all the difference. No neck strain after a long day of baking, and the pocket fits my phone.",
      },
    ],
    good: [
      {
        title: "Nice, wrinkles a lot",
        body: "Very good quality, but it does wrinkle easily. I've decided I like the relaxed look.",
      },
      {
        title: "Shrank a little",
        body: "Shrank slightly after the first warm wash, so follow the cold wash instruction. Still fits the table.",
      },
    ],
    mixed: [
      {
        title: "Colour is darker than shown",
        body: "The Rust is closer to brick red than the photos. Quality is great though.",
      },
    ],
    poor: [
      {
        title: "Loose thread",
        body: "One napkin had a loose thread along the hem. Easy to fix, but not what I expect at this price.",
      },
    ],
  },
  objects: {
    great: [
      {
        title: "Small but makes a difference",
        body: "Such a small thing, but my bedside table finally looks tidy. Rings and earrings stay in the middle.",
      },
      {
        title: "Smells amazing",
        body: "The Calamansi scent is fresh without being sweet. It burns evenly, and I'm already using the cup for my toothbrush.",
      },
      {
        title: "Perfect little gift",
        body: "Bought several for Christmas presents. Everyone loved them and the wrapping was lovely.",
      },
      {
        title: "Holds tapers straight",
        body: "Finally a candle holder where the taper doesn't lean. No foil, no wax tricks needed.",
      },
    ],
    good: [
      {
        title: "Cute, smaller than expected",
        body: "Really cute and well made. It's quite small, so check the size if you want it for anything bigger than rings.",
      },
      {
        title: "Sturdy hooks",
        body: "Very sturdy once installed. The fittings are good but you'll need a drill for concrete walls.",
      },
    ],
    mixed: [
      {
        title: "Scent fades quickly",
        body: "Lovely at first but the scent is quite faint after the first few burns. The cup is beautiful.",
      },
    ],
    poor: [
      {
        title: "Too small for incense I have",
        body: "The hole is too narrow for the thicker incense I use. Works fine for thin sticks.",
      },
    ],
  },
};

export function bandFor(rating: number): Band {
  if (rating >= 5) return "great";
  if (rating === 4) return "good";
  if (rating === 3) return "mixed";
  return "poor";
}
