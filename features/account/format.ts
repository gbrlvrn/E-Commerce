/** Dates on account pages, in the studio's time zone so every customer sees the same day. */
export const orderDate = new Intl.DateTimeFormat("en-PH", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Manila",
});

export const orderDateTime = new Intl.DateTimeFormat("en-PH", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Manila",
});
