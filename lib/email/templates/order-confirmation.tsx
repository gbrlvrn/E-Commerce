import { Button, Column, Img, Row, Section, Text } from "react-email";

import { formatMoney } from "@/lib/money";

import { EmailLayout, emailButton, emailColors, emailHeading, emailMuted, emailText } from "./layout";

export interface OrderEmailItem {
  productName: string;
  variantTitle: string;
  quantity: number;
  lineTotalCents: number;
  imageUrl: string | null;
}

export interface OrderEmailData {
  number: string;
  customerName: string;
  items: OrderEmailItem[];
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  address: {
    fullName: string;
    line1: string;
    line2?: string;
    city: string;
    province: string;
    postalCode: string;
  };
  orderUrl: string;
}

function TotalRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const style = { ...emailText, margin: "0 0 6px", fontWeight: strong ? 600 : 400 };
  return (
    <Row>
      <Column style={{ ...style, color: strong ? emailColors.ink : emailColors.inkMuted }}>{label}</Column>
      <Column style={{ ...style, textAlign: "right" }}>{value}</Column>
    </Row>
  );
}

export function OrderConfirmationEmail({ order }: { order: OrderEmailData }) {
  const first = order.customerName.split(" ")[0] || order.customerName;
  const { address } = order;
  return (
    <EmailLayout preview={`Order ${order.number} is confirmed. We’ll pack it within two working days.`}>
      <Text style={emailHeading}>Thank you, {first}</Text>
      <Text style={emailText}>
        Your order <strong>{order.number}</strong> is confirmed. We pack orders within two working days and
        email you the tracking number when it ships.
      </Text>

      <Section style={{ margin: "24px 0", borderTop: `1px solid ${emailColors.border}` }}>
        {order.items.map((item) => (
          <Row
            key={`${item.productName}-${item.variantTitle}`}
            style={{ borderBottom: `1px solid ${emailColors.border}` }}
          >
            <Column style={{ width: "64px", padding: "12px 12px 12px 0" }}>
              {item.imageUrl ? (
                <Img
                  src={item.imageUrl}
                  alt=""
                  width="56"
                  height="70"
                  style={{
                    borderRadius: "6px",
                    objectFit: "cover",
                    backgroundColor: emailColors.surfaceMuted,
                  }}
                />
              ) : null}
            </Column>
            <Column style={{ padding: "12px 0" }}>
              <Text style={{ ...emailText, margin: 0 }}>{item.productName}</Text>
              <Text style={{ ...emailMuted, margin: 0 }}>
                {item.variantTitle} × {item.quantity}
              </Text>
            </Column>
            <Column style={{ ...emailText, margin: 0, textAlign: "right", padding: "12px 0" }}>
              {formatMoney(item.lineTotalCents)}
            </Column>
          </Row>
        ))}
      </Section>

      <Section style={{ marginBottom: "24px" }}>
        <TotalRow label="Subtotal" value={formatMoney(order.subtotalCents)} />
        {order.discountCents > 0 ? (
          <TotalRow
            label={order.discountCode ? `Discount (${order.discountCode})` : "Discount"}
            value={`−${formatMoney(order.discountCents)}`}
          />
        ) : null}
        <TotalRow
          label="Shipping"
          value={order.shippingCents === 0 ? "Free" : formatMoney(order.shippingCents)}
        />
        <TotalRow label="Total" value={formatMoney(order.totalCents)} strong />
        <Text style={{ ...emailMuted, margin: "4px 0 0" }}>Includes {formatMoney(order.taxCents)} VAT.</Text>
      </Section>

      <Text style={{ ...emailText, margin: "0 0 4px", fontWeight: 600 }}>Shipping to</Text>
      <Text style={{ ...emailText, color: emailColors.inkMuted }}>
        {address.fullName}
        <br />
        {address.line1}
        {address.line2 ? (
          <>
            <br />
            {address.line2}
          </>
        ) : null}
        <br />
        {address.city}, {address.province} {address.postalCode}
      </Text>

      <Button href={order.orderUrl} style={emailButton}>
        View your order
      </Button>
    </EmailLayout>
  );
}
