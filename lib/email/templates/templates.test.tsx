// @vitest-environment node
import { render } from "react-email";
import { describe, expect, it } from "vitest";

import { OrderConfirmationEmail } from "./order-confirmation";
import { PasswordResetEmail } from "./password-reset";
import { ShippingUpdateEmail } from "./shipping-update";

const order = {
  number: "NC-10482",
  customerName: "Ana Reyes",
  items: [
    {
      productName: "Everyday Mug",
      variantTitle: "Ash",
      quantity: 2,
      lineTotalCents: 230_000,
      imageUrl: null,
    },
  ],
  subtotalCents: 230_000,
  discountCents: 23_000,
  discountCode: "WELCOME10",
  shippingCents: 15_000,
  taxCents: 23_786,
  totalCents: 222_000,
  address: {
    fullName: "Ana Reyes",
    line1: "12 Mabini St",
    city: "Quezon City",
    province: "Metro Manila",
    postalCode: "1100",
  },
  orderUrl: "https://example.com/account/orders/NC-10482",
};

describe("email templates", () => {
  it("renders the order confirmation with its totals, as HTML and plain text", async () => {
    const element = <OrderConfirmationEmail order={order} />;
    const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
    expect(html).toContain("NC-10482");
    expect(html).toContain('lang="en"');
    for (const part of [
      "Thank you, Ana",
      "Everyday Mug",
      "Discount (WELCOME10)",
      "₱2,220.00",
      "Includes ₱237.86 VAT.",
    ]) {
      expect(text).toContain(part);
    }
  });

  it("renders the shipping update with the tracking number", async () => {
    const text = await render(
      <ShippingUpdateEmail
        order={{
          number: "NC-10482",
          customerName: "Ana Reyes",
          carrier: "LBC",
          trackingNumber: "LBC123",
          orderUrl: "https://example.com",
        }}
      />,
      { plainText: true },
    );
    expect(text).toContain("LBC123");
    expect(text).toContain("Hi Ana");
  });

  it("puts the reset link in the password reset email", async () => {
    const html = await render(
      <PasswordResetEmail name="Ana Reyes" url="https://example.com/reset?token=abc" />,
    );
    expect(html).toContain("https://example.com/reset?token=abc");
  });
});
