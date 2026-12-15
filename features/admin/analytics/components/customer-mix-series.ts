/** The two series of the customer mix chart, shared by the lazy plot and the eager legend and table. */
export interface Point {
  bucket: string;
  newOrders: number;
  returningOrders: number;
}

export const series = [
  { key: "newOrders", label: "First orders (new customers)", color: "var(--chart-1)" },
  { key: "returningOrders", label: "Repeat orders (returning customers)", color: "var(--chart-2)" },
] as const;
