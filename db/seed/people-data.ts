/**
 * Names and places for seeded customers. Every email uses the reserved
 * example.com/.net/.org domains, so no seeded address can reach a real inbox.
 */

export const firstNames = [
  "Andrea",
  "Bea",
  "Carlo",
  "Camille",
  "Dani",
  "Elijah",
  "Francesca",
  "Gabriel",
  "Hannah",
  "Isabel",
  "Jasmine",
  "Joaquin",
  "Kristine",
  "Liam",
  "Lorenzo",
  "Maria",
  "Marco",
  "Mika",
  "Nadine",
  "Nico",
  "Patricia",
  "Paula",
  "Rafael",
  "Regina",
  "Sam",
  "Sofia",
  "Tricia",
  "Vince",
  "Ysabel",
  "Zach",
  "Alyssa",
  "Bianca",
  "Diego",
  "Erika",
  "Gino",
  "Jessa",
  "Kyla",
  "Luis",
  "Mae",
  "Rina",
] as const;

export const lastNames = [
  "Aquino",
  "Bautista",
  "Castillo",
  "Cruz",
  "Dela Cruz",
  "Del Rosario",
  "Domingo",
  "Flores",
  "Garcia",
  "Gonzales",
  "Lim",
  "Lopez",
  "Manalo",
  "Mercado",
  "Navarro",
  "Ocampo",
  "Pascual",
  "Ramos",
  "Reyes",
  "Rivera",
  "Santiago",
  "Santos",
  "Tan",
  "Torres",
  "Uy",
  "Valdez",
  "Villanueva",
  "Yap",
] as const;

export const emailDomains = ["example.com", "example.net", "example.org"] as const;

export interface Place {
  city: string;
  province: string;
  postalCode: string;
  /** Relative share of customers; Metro Manila dominates real PH e-commerce. */
  weight: number;
}

export const places: Place[] = [
  { city: "Quezon City", province: "Metro Manila", postalCode: "1100", weight: 8 },
  { city: "Makati", province: "Metro Manila", postalCode: "1200", weight: 6 },
  { city: "Pasig", province: "Metro Manila", postalCode: "1600", weight: 5 },
  { city: "Taguig", province: "Metro Manila", postalCode: "1634", weight: 5 },
  { city: "Manila", province: "Metro Manila", postalCode: "1000", weight: 4 },
  { city: "Mandaluyong", province: "Metro Manila", postalCode: "1550", weight: 3 },
  { city: "Parañaque", province: "Metro Manila", postalCode: "1700", weight: 3 },
  { city: "Antipolo", province: "Rizal", postalCode: "1870", weight: 2 },
  { city: "Tagaytay", province: "Cavite", postalCode: "4120", weight: 1 },
  { city: "San Fernando", province: "Pampanga", postalCode: "2000", weight: 2 },
  { city: "Baguio", province: "Benguet", postalCode: "2600", weight: 2 },
  { city: "Lipa", province: "Batangas", postalCode: "4217", weight: 1 },
  { city: "Cebu City", province: "Cebu", postalCode: "6000", weight: 4 },
  { city: "Iloilo City", province: "Iloilo", postalCode: "5000", weight: 2 },
  { city: "Bacolod", province: "Negros Occidental", postalCode: "6100", weight: 2 },
  { city: "Dumaguete", province: "Negros Oriental", postalCode: "6200", weight: 1 },
  { city: "Davao City", province: "Davao del Sur", postalCode: "8000", weight: 3 },
  { city: "Cagayan de Oro", province: "Misamis Oriental", postalCode: "9000", weight: 1 },
];

export const streets = [
  "Mabini Street",
  "Rizal Avenue",
  "Kalayaan Avenue",
  "Maginhawa Street",
  "Katipunan Avenue",
  "Jupiter Street",
  "Sampaguita Street",
  "Acacia Lane",
  "Narra Street",
  "Molave Drive",
  "Banaba Road",
  "Session Road",
  "Gorordo Avenue",
  "Lacson Street",
  "Burgos Street",
  "Luna Street",
  "Escario Street",
] as const;

export const barangays = [
  "Brgy. San Antonio",
  "Brgy. Poblacion",
  "Brgy. Teachers Village",
  "Brgy. Bel-Air",
  "Brgy. Kapitolyo",
  "Brgy. Ugong Norte",
  "Brgy. Lahug",
  "Brgy. Camp 7",
  "Brgy. Santa Cruz",
  "Brgy. Malate",
] as const;

export const carriers = [
  { name: "LBC", prefix: "LBC" },
  { name: "J&T Express", prefix: "JT" },
  { name: "Ninja Van", prefix: "NV" },
] as const;
