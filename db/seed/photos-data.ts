/**
 * Product and collection photography. Every photo is from Unsplash under the
 * Unsplash License and is hotlinked from images.unsplash.com, as Unsplash asks.
 * Credits are listed in CREDITS.md and on the /credits page.
 *
 * blurDataUrl is a 10×12px WebP of the same crop, used as the loading placeholder.
 * Keep them tiny: each one is inlined twice per image (HTML and RSC payload).
 */
import type { Photo } from "../../lib/images/photos.ts";

/** Two photos per product, the first is the cover. Keyed by product slug. */
export const productPhotos: Record<string, Photo[]> = {
  "everyday-mug": [
    {
      id: "1782351094137-14cef7134c18",
      photographer: "Adam Rasheed",
      username: "adamrasheed",
      alt: "Everyday Mug in a speckled glaze on a wooden table",
      blurDataUrl:
        "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoKAAwAAsBMJZACdAELWw+5lADyps1Dow5/ab686m3/mfJH7u8TcPtNwP7u82lnzEhbzstJmc3Cc1uKK0AAAA==",
    },
    {
      id: "1782351112349-a0b0806aa0ef",
      photographer: "Adam Rasheed",
      username: "adamrasheed",
      alt: "Close view of the glaze breaking from brown to cream at the rim",
      blurDataUrl:
        "data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAAAQAgCdASoKAAwAAsBMJZgCdADdRzW1z5kAAPjjV+/qx02s7hEoXEy4jQPgi9JmHPobF0jZtYOQPGxqIFpVlFe6TGFLmleHr0VvkXAAAAA=",
    },
  ],
  "everyday-dinner-plate": [
    {
      id: "1632996547863-828cf385e4cf",
      photographer: "Kasia Sikorska",
      username: "kasiasikorska",
      alt: "Chalk Dinner Plate with a sprig of dried grass, seen from above",
      blurDataUrl:
        "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADwAQCdASoKAAwAAsBMJZwCsAEfh1SvbAAA/vUeOLFh0pntVjibgpCDzTqfpCzSeWvqYb9AAAA=",
    },
    {
      id: "1670843840695-be4ce9626145",
      photographer: "Joanna Stołowicz",
      username: "joanna_stolowicz",
      alt: "Dinner Plate and spoon on a wooden table",
      blurDataUrl:
        "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoKAAwAAsBMJYgCdADbmHHNBgAA/iavO8kcCAH+FsGEKqYbw27YJ1qzQ64QsHCjnJswJ/6zoCjlYWHJfZw4YouRE4AAAA==",
    },
  ],
  "shallow-pasta-bowl": [
    {
      id: "1769163211419-f6befc56b8ff",
      photographer: "Qian Zhao",
      username: "qianzhao",
      alt: "Shallow Pasta Bowl in a pale glaze with a wide rim",
      blurDataUrl:
        "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoKAAwAAsBMJYwCdAEPDDjsQAAA/vG1NSpY0nl8/MD9a1LaZgpRptB6XiJHv7ljZBU3HCnRLFizekP6ZaG2AAAA",
    },
    {
      id: "1594761077405-876e6bf97b50",
      photographer: "Andrew Valdivia",
      username: "donovan_valdivia",
      alt: "A stack of white bowls on a wooden table",
      blurDataUrl:
        "data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoKAAwAAsBMJYgCdAEQFDp/nHbWAP7uQiOrdm5I/57VtM5Yl9fjr89/oaEw1x8cOU1kfBGR1piWaus0AAA=",
    },
  ],
  "small-breakfast-bowl": [
    {
      id: "1601859785003-1b9760be7cd3",
      photographer: "Susan Wilkinson",
      username: "susan_wilkinson",
      alt: "Breakfast Bowl with a soft glaze on a white table",
      blurDataUrl:
        "data:image/webp;base64,UklGRjIAAABXRUJQVlA4ICYAAACwAQCdASoKAAwAAsBMJaQAAuYzjxLAAP72IMlkj2WojitJzNgAAA==",
    },
    {
      id: "1577576223085-3eb295cd414f",
      photographer: "khloe arledge",
      username: "khloephoto",
      alt: "Small bowls in several glazes laid out from above",
      blurDataUrl:
        "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAADwAQCdASoKAAwAAsBMJQBOgCFpdlP2PwAA/puMYjR/cKnyVzxP047eOZ1S66an3TazbmCJq+giFGkRrJxL2lEyr1oioAAA",
    },
  ],
  "espresso-cup-and-saucer": [
    {
      id: "1605117012605-b68dedd4accc",
      photographer: "Jocelyn Morales",
      username: "molnj",
      alt: "Espresso cup in a clay-brown glaze on its saucer",
      blurDataUrl:
        "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAAAwAgCdASoKAAwAAsBMJZwCdAD0ZqLh2ZEgAAD+9HwZEnJXOSSO90/8NlOvLoQDVlulp+30dk/DtbF7JPz88kst+doo6zc35w/YiBHLwBAAAA==",
    },
    {
      id: "1649270716777-1bd08cb443f5",
      photographer: "Suzanne Boureau",
      username: "suboceramics",
      alt: "Two handmade cups side by side on a wooden table",
      blurDataUrl:
        "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoKAAwAAsBMJaACdAD0um31/6AA99wYk/iryP8v2Rl2BbcZrKIHAp03gMKYz6JDbTlK05LBVfMCzENWcNqLthiMeJyhhfoxtmuCAAAA",
    },
  ],
  "serving-platter": [
    {
      id: "1633856858940-42229cb53dd3",
      photographer: "Kasia Sikorska",
      username: "kasiasikorska",
      alt: "Wide white Serving Platter on a pale tablecloth",
      blurDataUrl:
        "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADwAQCdASoKAAwAAsBMJZQCdAEQD0vJCAAA/sULrojM31+Q7SaQldB2zpFeYT8B4fFfy3YR4AA=",
    },
    {
      id: "1620818309896-df4306ec95d8",
      photographer: "Aleksey Cherenkevich",
      username: "cherenkevich",
      alt: "Round white platters stacked on a shelf",
      blurDataUrl:
        "data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAADwAQCdASoKAAwAAsBMJZwAAxZd74kjAUAA/vhvvQQkanvsspVDkSw12+E05MtJW3V3bCwpZ2aFP6HVJAAAAA==",
    },
  ],
  "bud-vase": [
    {
      id: "1633000116322-d7f5cb7d3ebb",
      photographer: "Kasia Sikorska",
      username: "kasiasikorska",
      alt: "Small white Bud Vase holding a single stem",
      blurDataUrl:
        "data:image/webp;base64,UklGRjQAAABXRUJQVlA4ICgAAADQAQCdASoKAAwAAsBMJaQAAudRmXxAAAD+9j2m6xazV3ga4TpW0AAA",
    },
    {
      id: "1631125915361-b749fdeea230",
      photographer: "Yana Hurska",
      username: "yana_hurska",
      alt: "Bud Vase on a grey concrete floor in soft light",
      blurDataUrl:
        "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADQAQCdASoKAAwAAsBMJZQAAlwZRTdhQAD+iLP4mLq12tYV86owamjuhfM+WLWjFv9ybjAA",
    },
  ],
  "tall-ribbed-vase": [
    {
      id: "1612196808214-b8e1d6145a8c",
      photographer: "Mathilde Langevin",
      username: "mathildelangevin",
      alt: "Tall white vase on a wooden table beside a window",
      blurDataUrl:
        "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADwAQCdASoKAAwAAsBMJQBOgBulnVOsNAAA/vCwnZgult21MlJvVXB2AS9OvuZ2giDBBvJ3+S8yAzHUPebEgAAA",
    },
    {
      id: "1572853566597-b83cde546912",
      photographer: "WARION Taipei",
      username: "wariontaipei",
      alt: "Two white vases of different heights",
      blurDataUrl:
        "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAAAQAgCdASoKAAwAAsBMJZQCdADdppqQAXsAAPAxMjYStZAsroGn3RzieOCIItJjxRhBHbZ2rZQbIg7SbUG7AAAA",
    },
  ],
  "round-pitcher": [
    {
      id: "1784901389095-9843fdc5463e",
      photographer: "Md Ishak Rahman",
      username: "mdishakrahman",
      alt: "Off-white Round Pitcher with a pulled spout",
      blurDataUrl:
        "data:image/webp;base64,UklGRiwAAABXRUJQVlA4ICAAAAAwAQCdASoKAAwAAsBMJaQAA3AA/vd2OGBlsnX2pgAAAA==",
    },
    {
      id: "1631125915902-d8abe9225ff2",
      photographer: "Yana Hurska",
      username: "yana_hurska",
      alt: "Three unglazed clay vessels on a white table",
      blurDataUrl:
        "data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAADwAQCdASoKAAwAAsBMJYwCdADRY1wJpAAA/tWPuSE9SO0647QlwXzeD5aCzVEYXv1AAA==",
    },
  ],
  "low-ikebana-bowl": [
    {
      id: "1587560555570-4d3f84dcee05",
      photographer: "Frédéric Dupont",
      username: "fdcdupont",
      alt: "Low bowl with a cream glaze over brown clay",
      blurDataUrl:
        "data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAACQAQCdASoKAAwAAsBMJZQAAp0EuqgA/vPzWZ6VDb++WSGMcUgugJuz5968i1cyiqqw0Cff1wAAAA==",
    },
    {
      id: "1622947344865-a7fcf40e88e7",
      photographer: "Shigeru Sakuma",
      username: "akariya",
      alt: "Low black bowl on a white table",
      blurDataUrl:
        "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoKAAwAAsBMJZwC7AELTLgtpiAA/vXU8ecyylCoAqDrCDktoCqDskk0v1+o6AAA",
    },
  ],
  "lidded-storage-jar": [
    {
      id: "1782351287912-04b98a7ed3d1",
      photographer: "Adam Rasheed",
      username: "adamrasheed",
      alt: "Lidded Jar with its lid set beside it on a wooden surface",
      blurDataUrl:
        "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADQAQCdASoKAAwAAsBMJZACdAEXfC4TgAD+7XJbX+pVNBfTZ9S9n+MSg+t3tvC5wwuvbE0+J6Daesu/TeAxFriVaBe5ezm0Tcoa8M3VCXZQAAAA",
    },
    {
      id: "1556321360-f492c2ffea64",
      photographer: "Cristina Matos-Albers",
      username: "matosalbers",
      alt: "Grey lidded jar tied with brown thread",
      blurDataUrl:
        "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAADQAQCdASoKAAwAAsBMJQBWACP7bNsBAAD5VqvSvkkL58PK3wbGsM1BGCfZMubR5AA+jd+8PP36OqVKsy0RLcpIDU+R7/tcM0PHAyVS9/wAAA==",
    },
  ],
  "planter-with-saucer": [
    {
      id: "1588440691140-09155c1be58a",
      photographer: "Zakkaria Ahmed",
      username: "zakkaria",
      alt: "Leafy plant in a white ceramic planter",
      blurDataUrl:
        "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoKAAwAAsBMJZwCw7DZJTp6AAD+0rUUr1+26TGEyy9Lq/HD5NaAGYHng9aqB90F1YkmMjBYhegMp3mzvQSgAA==",
    },
    {
      id: "1554936198-b66e9f8ec01a",
      photographer: "Andy Crone",
      username: "andycrone",
      alt: "White planter with a trailing green plant",
      blurDataUrl:
        "data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAACwAQCdASoKAAwAAsBMJYwAAudSMciAAP75bVL13HdSyUFNMeCoBDKLYxWG+5PfbEAAAA==",
    },
  ],
  "stonewashed-linen-napkins": [
    {
      id: "1596433904500-97b901c5d274",
      photographer: "Svitlana",
      username: "kekse_und_ich",
      alt: "Folded linen napkins on a wooden table",
      blurDataUrl:
        "data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAACwAQCdASoKAAwAAsBMJZQCdADxyCYAAP7I2S5NpOHAdW2Vko7Elm9IRIxY2xeSseOpcd2jmV0AAA==",
    },
    {
      id: "1596433904493-c7ae3d6d179f",
      photographer: "Svitlana",
      username: "kekse_und_ich",
      alt: "Linen napkins in two colors stacked on a wooden box",
      blurDataUrl:
        "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAAAQAgCdASoKAAwAAsBMJZQCdADcXFMokrAAAP6UNNgtv9Ns8M3R8R0oYFDLN2jS1cr8Z4HkJTdoaYs/KQeWEJTRS0aQAA==",
    },
  ],
  "linen-table-runner": [
    {
      id: "1758810741861-d206a70a539a",
      photographer: "Bruno Ngarukiye",
      username: "itsbrunoagain",
      alt: "Table set with plates and a linen napkin on a woven placemat",
      blurDataUrl:
        "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAACwAQCdASoKAAwAAsBMJQBOgBuAi9WIAP7SA9A0yLglVaEKMxsmuBmu6vBi/88QnMdMLTqvsHnW7QtnFVIZs6RS6u6Zg4AA",
    },
    {
      id: "1692651435527-a3ecf950ae30",
      photographer: "Willy the Wizard",
      username: "willythewizard",
      alt: "Table dressed in white linen",
      blurDataUrl:
        "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAAAQAgCdASoKAAwAAsBMJYgC7AELZVUnNDGAAP6FE+jd7Wd6rvXhRCqB6DZwKDIJ4HA13yjvpON1yLw2EoHTYo5tj2fvH+rgR6/MAAAA",
    },
  ],
  "linen-tablecloth": [
    {
      id: "1634665810235-011d663754e7",
      photographer: "Kateryna Hliznitsova",
      username: "kate_gliz",
      alt: "Soft folds of white stonewashed linen",
      blurDataUrl:
        "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAACwAQCdASoKAAwAAsBMJQBOgBs3XvrgAP7nlRmzJ1HSMa8G2X7GrXfeV8WUyJhjPNFtAD5rFuM2bYCmZXEMXDIYXCkAAA==",
    },
    {
      id: "1683803197203-0d743a38e41c",
      photographer: "Joana Abreu",
      username: "joanacabreu",
      alt: "Table with a linen cloth and a chair beside it",
      blurDataUrl:
        "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADwAQCdASoKAAwAAsBMJZQCdADclkyUpMAA/upWVoNbDxaL8ANoTMq+gIOVTwhWINWpi6VmtYn0DzPDFCOepu9vTK0uv94A+YMiBAfkQCjDLTbAAAA=",
    },
  ],
  "linen-apron": [
    {
      id: "1729774092032-31b9e3a4e368",
      photographer: "Golden Horn Bridge",
      username: "goldenhornbridge",
      alt: "Brown linen apron worn over a white shirt",
      blurDataUrl:
        "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAAAwAgCdASoKAAwAAsBMJYwCdAEfp0Ty5iZ5gAD+0rNkAQFnndfrSFSk0zBkNunuZe2gLuwBQiEwQmaCNdEhm14aZAAAAA==",
    },
    {
      id: "1729774091667-ff78f4da40f7",
      photographer: "Golden Horn Bridge",
      username: "goldenhornbridge",
      alt: "Linen apron worn in a kitchen",
      blurDataUrl:
        "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoKAAwAAsBMJZQC7AD0jP7B5gAA/gu5ahSEzTMg2CBcJn/mJFoko8IT1WiRH9a157h++R6XTKlhrReyMU8caIqAAAA=",
    },
  ],
  "waffle-linen-tea-towels": [
    {
      id: "1621256425101-7cd9a5df22d1",
      photographer: "Mary Borysova",
      username: "mary_borysova",
      alt: "White tea towel with fringed edges on a wooden table",
      blurDataUrl:
        "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoKAAwAAsBMJZACdADbIYGtkQAA/rhcrcWllZ4xDZkrKv+UeXQKW5rYNRt8p3Btu3UlD+eHWL1jDW4rzRbb8cJpHmgAAA==",
    },
    {
      id: "1639690265149-d70d289a6638",
      photographer: "Bree Anne",
      username: "breebuddy",
      alt: "White cloth with eucalyptus leaves",
      blurDataUrl:
        "data:image/webp;base64,UklGRkoAAABXRUJQVlA4ID4AAADwAQCdASoKAAwAAsBMJYwC7AEO8zeV4gAA/vQHMjqXbEyxBa9ZPBcE1s3t4eNJ9QKCpvzVJZdvfdl6VWAAAA==",
    },
  ],
  "linen-cushion-cover": [
    {
      id: "1611490135455-3a02bb9eb653",
      photographer: "Veronika Martinelli",
      username: "veronikamartinelli",
      alt: "White linen cushion on a round wooden stool",
      blurDataUrl:
        "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADQAQCdASoKAAwAAsBMJZQCdAELS3M04AD+6o2s5mUPbRPtmiumb3jnGznOgEmNmbU9XP1R2l9uAAAA",
    },
    {
      id: "1611489704434-2612dc89c992",
      photographer: "Veronika Martinelli",
      username: "veronikamartinelli",
      alt: "Linen cushions in white and rust on a woven throw",
      blurDataUrl:
        "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADQAQCdASoKAAwAAsBMJYwCdADdf+i0cAD+55d6L+avnClm1avrM8xfqfkcxGCbuwMYf8cXV/EGAAAA",
    },
  ],
  "incense-holder": [
    {
      id: "1639390167093-9c62311fe84d",
      photographer: "Cosmin Ursea",
      username: "cosminursea",
      alt: "Incense burning in a small ceramic holder",
      blurDataUrl:
        "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAACwAQCdASoKAAwAAsBMJQBOgBIj04AAAM24CmCtozbVCiysYZ40eWMdPF51fV9IqkuK8m6cAAA=",
    },
    {
      id: "1715070990039-c6ef0ad6c2c2",
      photographer: "Kelsey He",
      username: "idwyss",
      alt: "Incense stick standing in a low ceramic dish",
      blurDataUrl:
        "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAACwAQCdASoKAAwAAsBMJZwAAp1Ifs4AAP7dx+Pwv6IOLxzzBQ9qN8woy3hgfQtDFKmt2SvwbGFCAAAA",
    },
  ],
  "ring-dish": [
    {
      id: "1796136631759-ea027b2847e3",
      photographer: "Ryoo Geon Uk",
      username: "geonuk",
      alt: "Small ring dish with a speckled blue glaze on a black surface",
      blurDataUrl:
        "data:image/webp;base64,UklGRkYAAABXRUJQVlA4IDoAAADwAQCdASoKAAwAAsBMJQBOgCHRuZnwdGAA/vRdECMeusw+3mYD6CBL09X88s1x0EDYh0BqDJxQ+AAA",
    },
    {
      id: "1796136632100-afe2608fb467",
      photographer: "Ryoo Geon Uk",
      username: "geonuk",
      alt: "Small dish in a speckled purple glaze",
      blurDataUrl:
        "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAACwAQCdASoKAAwAAsBMJZQAAuYxBQUQAP76ki10p6a7bLwV8tIiwYJMezn8VMJGe6nSAAAA",
    },
  ],
  "taper-candle-holder": [
    {
      id: "1575980105619-7c0345ae0680",
      photographer: "Annie Spratt",
      username: "anniespratt",
      alt: "Taper candle in a simple ceramic holder",
      blurDataUrl:
        "data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAADwAQCdASoKAAwAAsBMJZwCdAEPBdOlB8AA/vSbyuAIm2S9jb0Gx+/Bvsd7JcrADAA=",
    },
    {
      id: "1784398073688-3b34539402fc",
      photographer: "Nicole Sara",
      username: "nicolesara",
      alt: "Half-burned candle in a speckled ceramic holder",
      blurDataUrl:
        "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAAAwAgCdASoKAAwAAsBMJbACdLoAAxsF+TIwAAD+t95gN/mN8b7eo5BAEj6QHS/nRefcfW44ffzjWfjEn/G+HtBG/E8XiXxzAAA=",
    },
  ],
  "ceramic-spoon-set": [
    {
      id: "1723361750238-178cd967c4f5",
      photographer: "Aditya Sethia",
      username: "aditya_sethia_97",
      alt: "Four pale spoons lined up on a table",
      blurDataUrl:
        "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADwAQCdASoKAAwAAsBMJYwCdAEPDhfhAgAA/un+jwJP3wDCVl0zff9BZvPz1AtdBMYE4GpKousaNovhjsLwJBFpIPiZaKJ+AAA=",
    },
    {
      id: "1786107955398-3a6c7409536e",
      photographer: "Andreas Haslinger",
      username: "andreas_haslinger",
      alt: "Speckled mug with a spoon on a green marble surface",
      blurDataUrl:
        "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAADQAQCdASoKAAwAAsBMJZQAAqsqos/sQAD++dGWs5hLmA1ZPRNEB65/Yntb1E38DtyIIYw2/6VZ6L7TpvZ6nzQA",
    },
  ],
  "hand-poured-soy-candle": [
    {
      id: "1707839568938-f9b50bb88454",
      photographer: "New Flame",
      username: "newflameco",
      alt: "Two candles poured into white vessels",
      blurDataUrl:
        "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoKAAwAAsBMJZACdADyd26+MAD+cyUlfkAqCG3FwDGREnPamhMK7vhMvtp2HqKTcK1pdVaWi595HO7+UAAAAA==",
    },
    {
      id: "1603905179139-db12ab535ca9",
      photographer: "Hanna Balan",
      username: "fu_psi",
      alt: "Candle in a black and white holder on a wooden tray",
      blurDataUrl:
        "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoKAAwAAsBMJaACdAEedDTFZgAA/pckeYZoZwBMWWGvfUkfuAaUq/f3n5w/+LbIbztIDyn/cU4HyXaG3vXTwqV+xMhuomGWd9oAAAAA",
    },
  ],
  "wall-hooks": [
    {
      id: "1558711707-2343bbc0eaab",
      photographer: "Agata Create",
      username: "agatacreate",
      alt: "White wall hook on a white wall",
      blurDataUrl:
        "data:image/webp;base64,UklGRjQAAABXRUJQVlA4ICgAAAAwAQCdASoKAAwAAsBMJaQAA3AA/vHR0T585wCnG++f8IUonZxCoAAA",
    },
    {
      id: "1725821170342-8e23633689e7",
      photographer: "Frank Weichelt",
      username: "frankweichelt",
      alt: "Black hook mounted on a white wall",
      blurDataUrl:
        "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAACQAQCdASoKAAwAAsBMJaQATgAHnBAA/sdlgYLMwoZ/0d1nmGiMX55241aMBCQ7VfsDZ4bAAAA=",
    },
  ],
};

/** Cover photo for each collection. Keyed by collection slug. */
export const collectionPhotos: Record<string, Photo> = {
  tableware: {
    id: "1623682522867-ef176aa9c883",
    photographer: "Samuel Larocque",
    username: "samuellarocque",
    alt: "Rows of round white plates seen from above",
    blurDataUrl:
      "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAACwAQCdASoKAAwAAsBMJZwAAvwcfcM4AP7totu40yxMShW7gaAA4gr1AsAlJmgzBSUZDTcRQAA=",
  },
  vessels: {
    id: "1631125915973-e0d155a14e4e",
    photographer: "Yana Hurska",
    username: "yana_hurska",
    alt: "Three white ceramic jars on a white table",
    blurDataUrl:
      "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADwAQCdASoKAAwAAsBMJYwCdADdIxi7AAAA/q+m1udKaYLoXo2ALvtMgvp2sf8kcEYZ+rwAAAA=",
  },
  linen: {
    id: "1615799998603-7c6270a45196",
    photographer: "Kiwihug",
    username: "kiwihug",
    alt: "Close view of plain white woven linen",
    blurDataUrl: "data:image/webp;base64,UklGRiYAAABXRUJQVlA4IBoAAAAwAQCdASoKAAwABABMJaQAA3AA/vMWSoAAAA==",
  },
  objects: {
    id: "1609109522442-783c4d5aeffd",
    photographer: "Jessica Fadel",
    username: "jessicalfadel",
    alt: "White candle in a dark candle holder",
    blurDataUrl:
      "data:image/webp;base64,UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoKAAwAAsBMJYwCdAEUVBq2bxQAAP72ZX9a3u1bLsj9uPzw5htjs4zE3Ef/YQm74Ym+lzdSixBaTAL3gAA=",
  },
};
