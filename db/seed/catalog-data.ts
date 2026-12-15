/**
 * The Nord & Clay catalog: 24 products across 4 collections. Prices are in
 * centavos (₱1,150.00 = 115000) and include VAT.
 */

export interface SeedCollection {
  slug: string;
  name: string;
  description: string;
}

export interface SeedVariant {
  options: Record<string, string>;
  priceCents: number;
  compareAtCents?: number;
  /** Stock after seeding. Units sold by seeded orders are added on top as initial stock. */
  stock: number;
  lowStockThreshold?: number;
}

export interface SeedProduct {
  code: string;
  slug: string;
  name: string;
  collection: string;
  summary: string;
  description: string;
  materials: string;
  care: string;
  dimensions: string;
  featured?: boolean;
  variants: SeedVariant[];
}

export const collectionsData: SeedCollection[] = [
  {
    slug: "tableware",
    name: "Tableware",
    description:
      "Plates, bowls and cups for every day. Wheel-thrown stoneware in four glazes that mix and match across the table.",
  },
  {
    slug: "vessels",
    name: "Vessels",
    description:
      "Vases, jars and pitchers made to be used. Each one is thrown, trimmed and glazed by hand, so no two are the same.",
  },
  {
    slug: "linen",
    name: "Linen",
    description:
      "Stonewashed European linen, cut and sewn in small runs. Soft from the first use and softer with every wash.",
  },
  {
    slug: "objects",
    name: "Objects",
    description:
      "Small things for the home: candle holders, ring dishes, hooks and a few gifts that are easy to love.",
  },
];

const stoneware =
  "Mid-fire stoneware clay, lead-free glaze. Fired to 1,240°C in our studio kiln in Quezon City.";
const stonewareCare =
  "Dishwasher safe. Microwave safe for reheating. Avoid sudden temperature changes, such as pouring boiling water into a cold piece.";
const decorativeCare = "Wipe clean with a damp cloth. Not for food use.";
const linenMaterials = "100% European flax linen, 190 gsm, stonewashed. OEKO-TEX certified.";
const linenCare =
  "Machine wash cold on a gentle cycle with similar colors. Tumble dry low or line dry. Iron while slightly damp, if you iron at all.";

export const productsData: SeedProduct[] = [
  /* Tableware */
  {
    code: "MUG",
    slug: "everyday-mug",
    name: "Everyday Mug",
    collection: "tableware",
    summary: "A wide, steady mug that sits well in both hands.",
    description:
      "Our most-made piece. The handle is pulled by hand and fits three fingers, and the base is left raw so it grips the table. Glaze breaks to clay at the rim, so every mug carries a slightly different line.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "9cm tall, 8.5cm across the rim. Holds 350ml. About 380g.",
    featured: true,
    variants: [
      { options: { Glaze: "Ash" }, priceCents: 115000, stock: 24 },
      { options: { Glaze: "Moss" }, priceCents: 115000, stock: 3 },
      { options: { Glaze: "Chalk" }, priceCents: 115000, stock: 31 },
    ],
  },
  {
    code: "PLT",
    slug: "everyday-dinner-plate",
    name: "Dinner Plate",
    collection: "tableware",
    summary: "A low-rimmed plate that keeps sauces in and lets food sit flat.",
    description:
      "Thrown on the wheel, then trimmed with a gentle lip that stops a spoonful of curry reaching the edge. Stacks neatly with the side plate and pasta bowl.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "27cm across, 2.5cm tall. About 820g.",
    featured: true,
    variants: [
      { options: { Glaze: "Chalk" }, priceCents: 145000, stock: 40 },
      { options: { Glaze: "Ash" }, priceCents: 145000, stock: 18 },
    ],
  },
  {
    code: "PBW",
    slug: "shallow-pasta-bowl",
    name: "Pasta Bowl",
    collection: "tableware",
    summary: "Wide and shallow, for pasta, salads and rice bowls.",
    description:
      "Somewhere between a plate and a bowl. The wide well holds a generous serving without hiding it, and the rim gives you somewhere to rest a fork.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "22cm across, 5cm deep. Holds about 750ml.",
    variants: [
      { options: { Glaze: "Chalk" }, priceCents: 135000, stock: 22 },
      { options: { Glaze: "Moss" }, priceCents: 135000, stock: 9 },
    ],
  },
  {
    code: "BBW",
    slug: "small-breakfast-bowl",
    name: "Breakfast Bowl",
    collection: "tableware",
    summary: "The right size for champorado, oats or a side of fruit.",
    description:
      "A deep, round bowl with a thick foot so it stays cool to hold. The one people come back for in sets of four.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "14cm across, 7cm deep. Holds 450ml.",
    variants: [
      { options: { Glaze: "Ash" }, priceCents: 89000, stock: 36 },
      { options: { Glaze: "Chalk" }, priceCents: 89000, stock: 28 },
      { options: { Glaze: "Iron" }, priceCents: 89000, stock: 0 },
    ],
  },
  {
    code: "ESP",
    slug: "espresso-cup-and-saucer",
    name: "Espresso Cup & Saucer",
    collection: "tableware",
    summary: "A small, thick-walled cup that holds the heat.",
    description:
      "Sized for a double shot. The saucer has a shallow well so the cup doesn't slide, with room for a biscuit or a sugar cube.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "Cup 6cm tall, holds 90ml. Saucer 12cm across.",
    variants: [
      { options: { Glaze: "Ash" }, priceCents: 105000, stock: 14 },
      { options: { Glaze: "Iron" }, priceCents: 105000, stock: 11 },
    ],
  },
  {
    code: "PLA",
    slug: "serving-platter",
    name: "Serving Platter",
    collection: "tableware",
    summary: "An oval platter for whole fish, lechon kawali or a long table of sides.",
    description:
      "Built from a thrown ring that is pressed and stretched into an oval, so the walls stay soft and slightly uneven. Big enough to be the centre of the table.",
    materials: stoneware,
    care: "Dishwasher safe. Not for the microwave or oven. Hand washing keeps the glaze edge looking its best.",
    dimensions: "Medium: 34 × 24cm. Large: 42 × 28cm. Both 4cm tall.",
    featured: true,
    variants: [
      { options: { Glaze: "Chalk", Size: "Medium" }, priceCents: 260000, stock: 8 },
      { options: { Glaze: "Chalk", Size: "Large" }, priceCents: 340000, stock: 2, lowStockThreshold: 3 },
    ],
  },

  /* Vessels */
  {
    code: "BUD",
    slug: "bud-vase",
    name: "Bud Vase",
    collection: "vessels",
    summary: "For a single stem, a sprig of santan or a few dried grasses.",
    description:
      "A narrow neck holds one stem upright without fuss. Group three in different glazes along a windowsill.",
    materials: `${stoneware} Glazed inside so it holds water.`,
    care: "Hand wash. Change the water every two days to keep flowers fresh and the glaze clean.",
    dimensions: "12cm tall, 6cm wide. Opening 1.5cm.",
    variants: [
      { options: { Glaze: "Ash" }, priceCents: 78000, stock: 26 },
      { options: { Glaze: "Iron" }, priceCents: 78000, stock: 19 },
      { options: { Glaze: "Moss" }, priceCents: 78000, stock: 12 },
    ],
  },
  {
    code: "RVS",
    slug: "tall-ribbed-vase",
    name: "Ribbed Vase",
    collection: "vessels",
    summary: "A tall vase with ribs pulled by hand on the wheel.",
    description:
      "The ribs catch the light and pool the glaze, so the colour shifts from pale at the ridges to deep in the grooves. Tall enough for branches.",
    materials: `${stoneware} Glazed inside so it holds water.`,
    care: "Hand wash with a bottle brush. Dry upside down.",
    dimensions: "30cm tall, 13cm wide at the shoulder.",
    featured: true,
    variants: [
      { options: { Glaze: "Chalk" }, priceCents: 245000, stock: 6 },
      { options: { Glaze: "Iron" }, priceCents: 245000, stock: 4 },
    ],
  },
  {
    code: "PIT",
    slug: "round-pitcher",
    name: "Round Pitcher",
    collection: "vessels",
    summary: "Pours water, calamansi juice or flowers, equally well.",
    description:
      "A full, round body with a pinched spout that pours without dripping. The handle is wide enough for a full hand when the pitcher is heavy.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "18cm tall. Holds 1.2 litres.",
    variants: [
      { options: { Glaze: "Chalk" }, priceCents: 220000, stock: 10 },
      { options: { Glaze: "Ash" }, priceCents: 220000, stock: 7 },
    ],
  },
  {
    code: "IKB",
    slug: "low-ikebana-bowl",
    name: "Low Flower Bowl",
    collection: "vessels",
    summary: "A wide, low bowl for floating blooms or a kenzan arrangement.",
    description:
      "Wide enough for a pin frog and a few stems, shallow enough that the arrangement stays the focus. Also a good fruit bowl.",
    materials: `${stoneware} Glazed inside so it holds water.`,
    care: "Hand wash. Dry fully before storing.",
    dimensions: "26cm across, 6cm tall.",
    variants: [{ options: { Glaze: "Iron" }, priceCents: 198000, stock: 5 }],
  },
  {
    code: "JAR",
    slug: "lidded-storage-jar",
    name: "Lidded Jar",
    collection: "vessels",
    summary: "For coffee beans, rice, salt or anything worth keeping in sight.",
    description:
      "The lid is thrown to fit its own jar, so lids and jars are numbered in pairs underneath. A cork-free fit keeps out ants and humidity.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "Small: 11cm tall, holds 500ml. Large: 16cm tall, holds 1.1 litres.",
    variants: [
      { options: { Glaze: "Chalk", Size: "Small" }, priceCents: 125000, stock: 15 },
      { options: { Glaze: "Chalk", Size: "Large" }, priceCents: 185000, stock: 9 },
      { options: { Glaze: "Ash", Size: "Small" }, priceCents: 125000, stock: 12 },
      { options: { Glaze: "Ash", Size: "Large" }, priceCents: 185000, stock: 4 },
    ],
  },
  {
    code: "PLN",
    slug: "planter-with-saucer",
    name: "Planter & Saucer",
    collection: "vessels",
    summary: "A planter with a drainage hole and its own matching saucer.",
    description:
      "Unglazed outside so the clay can breathe, glazed inside the saucer so water doesn't mark your shelf. Sized for most nursery pots.",
    materials: "Mid-fire stoneware clay. Raw exterior, glazed saucer.",
    care: "Empty the saucer after watering. Scrub with water and a soft brush; no soap needed.",
    dimensions: "Small fits a 12cm pot. Medium fits an 18cm pot.",
    variants: [
      { options: { Glaze: "Moss", Size: "Small" }, priceCents: 135000, stock: 13 },
      { options: { Glaze: "Moss", Size: "Medium" }, priceCents: 215000, stock: 6 },
      { options: { Glaze: "Chalk", Size: "Small" }, priceCents: 135000, stock: 17 },
      { options: { Glaze: "Chalk", Size: "Medium" }, priceCents: 215000, stock: 8 },
    ],
  },

  /* Linen */
  {
    code: "NAP",
    slug: "stonewashed-linen-napkins",
    name: "Linen Napkins, Set of 4",
    collection: "linen",
    summary: "Generous napkins that soften with every wash.",
    description:
      "Cut large enough to cover a lap and finished with a mitred corner. Stonewashed before they ship, so they're soft and relaxed from the first dinner.",
    materials: linenMaterials,
    care: linenCare,
    dimensions: "45 × 45cm each.",
    featured: true,
    variants: [
      { options: { Color: "Oat" }, priceCents: 145000, stock: 30 },
      { options: { Color: "Rust" }, priceCents: 145000, stock: 21 },
      { options: { Color: "Charcoal" }, priceCents: 145000, stock: 16 },
    ],
  },
  {
    code: "RUN",
    slug: "linen-table-runner",
    name: "Linen Table Runner",
    collection: "linen",
    summary: "A narrow runner that frames the table without covering it.",
    description:
      "Double-hemmed on all four sides and weighted enough to lie flat. The longer size suits an eight-seat table.",
    materials: linenMaterials,
    care: linenCare,
    dimensions: "40cm wide. 180cm or 240cm long.",
    variants: [
      { options: { Color: "Oat", Length: "180cm" }, priceCents: 165000, stock: 12 },
      { options: { Color: "Oat", Length: "240cm" }, priceCents: 195000, stock: 7 },
      { options: { Color: "Charcoal", Length: "180cm" }, priceCents: 165000, stock: 9 },
      { options: { Color: "Charcoal", Length: "240cm" }, priceCents: 195000, stock: 5 },
    ],
  },
  {
    code: "TCL",
    slug: "linen-tablecloth",
    name: "Linen Tablecloth",
    collection: "linen",
    summary: "A heavy tablecloth with a deep drop on every side.",
    description:
      "Sewn from a single width of linen, so there's no seam across the middle of the table. Wrinkles are part of the look; ironing is optional.",
    materials: linenMaterials,
    care: linenCare,
    dimensions: "150 × 220cm fits a 6-seat table. 150 × 300cm fits 8 to 10.",
    variants: [
      {
        options: { Color: "Oat", Size: "150 × 220cm" },
        priceCents: 380000,
        compareAtCents: 420000,
        stock: 6,
      },
      {
        options: { Color: "Oat", Size: "150 × 300cm" },
        priceCents: 460000,
        compareAtCents: 510000,
        stock: 3,
      },
    ],
  },
  {
    code: "APR",
    slug: "linen-apron",
    name: "Linen Apron",
    collection: "linen",
    summary: "A full apron with crossed straps that don't pull on the neck.",
    description:
      "Made for the studio and the kitchen. The straps cross at the back and button at the waist, and the deep front pocket holds a phone or a pair of shears.",
    materials: "100% heavyweight European linen, 260 gsm, stonewashed. Coconut-shell buttons.",
    care: linenCare,
    dimensions: "One size: 85cm long, 70cm wide. Straps adjust to fit most people.",
    variants: [
      { options: { Color: "Rust" }, priceCents: 185000, stock: 11 },
      { options: { Color: "Charcoal" }, priceCents: 185000, stock: 14 },
      { options: { Color: "Oat" }, priceCents: 185000, stock: 2, lowStockThreshold: 4 },
    ],
  },
  {
    code: "TWL",
    slug: "waffle-linen-tea-towels",
    name: "Waffle Tea Towels, Set of 2",
    collection: "linen",
    summary: "A waffle weave that dries glasses without leaving lint.",
    description:
      "The open weave holds more water than a flat towel and dries quickly between uses. Each has a cotton loop for hanging.",
    materials: "Linen and cotton waffle weave (55/45). Stonewashed.",
    care: linenCare,
    dimensions: "50 × 70cm each.",
    variants: [
      { options: { Color: "Oat" }, priceCents: 95000, stock: 34 },
      { options: { Color: "Rust" }, priceCents: 95000, stock: 20 },
    ],
  },
  {
    code: "CUS",
    slug: "linen-cushion-cover",
    name: "Linen Cushion Cover",
    collection: "linen",
    summary: "A plain cover with a hidden zip and an envelope back.",
    description:
      "Fits a standard 45cm insert snugly so the corners fill out. Mix colours across a sofa; they're dyed to sit together.",
    materials: `${linenMaterials} YKK concealed zip. Insert not included.`,
    care: linenCare,
    dimensions: "45 × 45cm.",
    variants: [
      { options: { Color: "Oat" }, priceCents: 155000, stock: 18 },
      { options: { Color: "Rust" }, priceCents: 155000, stock: 10 },
      { options: { Color: "Moss" }, priceCents: 155000, stock: 8 },
    ],
  },

  /* Objects */
  {
    code: "INC",
    slug: "incense-holder",
    name: "Incense Holder",
    collection: "objects",
    summary: "A small dish with a single hole that holds a stick at an angle.",
    description:
      "The ash falls into the dish rather than onto the shelf. Works with standard 2mm incense sticks.",
    materials: stoneware,
    care: "Tip out the ash and wipe clean.",
    dimensions: "10cm across, 2cm tall.",
    variants: [
      { options: { Glaze: "Ash" }, priceCents: 52000, stock: 27 },
      { options: { Glaze: "Iron" }, priceCents: 52000, stock: 23 },
    ],
  },
  {
    code: "RNG",
    slug: "ring-dish",
    name: "Ring Dish",
    collection: "objects",
    summary: "A small, shallow dish for rings, earrings and keys.",
    description:
      "The glaze pools in the centre, so small things slide to the middle instead of the edge. A favourite gift, especially in pairs.",
    materials: stoneware,
    care: decorativeCare,
    dimensions: "9cm across, 1.5cm tall.",
    variants: [
      { options: { Glaze: "Chalk" }, priceCents: 48000, stock: 38 },
      { options: { Glaze: "Moss" }, priceCents: 48000, stock: 25 },
    ],
  },
  {
    code: "TAP",
    slug: "taper-candle-holder",
    name: "Taper Candle Holder",
    collection: "objects",
    summary: "A weighted holder that keeps a taper candle straight.",
    description:
      "The deep socket grips standard 2.2cm tapers without wax or foil, and the wide base catches drips.",
    materials: stoneware,
    care: "Let wax harden, then lift it off. Wipe with warm water.",
    dimensions: "11cm across, 6cm tall.",
    variants: [
      { options: { Glaze: "Iron" }, priceCents: 89000, stock: 15 },
      { options: { Glaze: "Chalk" }, priceCents: 89000, stock: 13 },
    ],
  },
  {
    code: "SPN",
    slug: "ceramic-spoon-set",
    name: "Ceramic Spoons, Set of 4",
    collection: "objects",
    summary: "Small spoons for sugar, salt, spices and jam.",
    description:
      "Each spoon is pinched by hand, so the four in a set are siblings rather than twins. They sit in the Lidded Jar with the lid on.",
    materials: stoneware,
    care: stonewareCare,
    dimensions: "About 9cm long each.",
    variants: [{ options: { Glaze: "Chalk" }, priceCents: 74000, stock: 20 }],
  },
  {
    code: "CDL",
    slug: "hand-poured-soy-candle",
    name: "Soy Candle in Stoneware",
    collection: "objects",
    summary: "A slow-burning candle poured into one of our cups.",
    description:
      "When the candle is done, wash out the last of the wax and keep the cup. Burns for about 45 hours.",
    materials: "Soy wax, cotton wick, fragrance oils free of phthalates. Poured into a stoneware cup.",
    care: "Trim the wick to 5mm before each burn. Burn for no more than 3 hours at a time.",
    dimensions: "8cm tall, 8cm across. 220g of wax.",
    featured: true,
    variants: [
      { options: { Scent: "Fig Leaf" }, priceCents: 115000, stock: 22 },
      { options: { Scent: "Cedar & Smoke" }, priceCents: 115000, stock: 17 },
      { options: { Scent: "Calamansi" }, priceCents: 115000, stock: 4 },
    ],
  },
  {
    code: "HOK",
    slug: "wall-hooks",
    name: "Wall Hooks, Set of 3",
    collection: "objects",
    summary: "Round ceramic hooks for coats, bags and tea towels.",
    description:
      "Each hook screws to the wall through a hidden brass fitting. Strong enough for a full tote bag.",
    materials: `${stoneware} Brass screw fittings and wall plugs included.`,
    care: decorativeCare,
    dimensions: "5cm across, 4cm deep. Holds up to 5kg each.",
    variants: [
      { options: { Glaze: "Iron" }, priceCents: 98000, stock: 12 },
      { options: { Glaze: "Chalk" }, priceCents: 98000, stock: 16 },
    ],
  },
];
