import { Button, Text } from "react-email";

import { EmailLayout, emailButton, emailHeading, emailMuted, emailText } from "./layout";

export interface ShippingEmailData {
  number: string;
  customerName: string;
  carrier: string;
  trackingNumber: string;
  orderUrl: string;
}

/** Sent when staff mark an order shipped (admin, Phase 6). */
export function ShippingUpdateEmail({ order }: { order: ShippingEmailData }) {
  const first = order.customerName.split(" ")[0] || order.customerName;
  return (
    <EmailLayout preview={`Order ${order.number} is on its way with ${order.carrier}.`}>
      <Text style={emailHeading}>Your order is on its way</Text>
      <Text style={emailText}>Hi {first},</Text>
      <Text style={emailText}>
        Order <strong>{order.number}</strong> left the studio today with {order.carrier}. Your tracking number
        is <strong>{order.trackingNumber}</strong>.
      </Text>
      <Text style={emailText}>
        Deliveries in Metro Manila usually arrive in 1 to 3 working days, and 3 to 7 elsewhere in the
        Philippines.
      </Text>
      <Button href={order.orderUrl} style={emailButton}>
        Track your order
      </Button>
      <Text style={{ ...emailMuted, marginTop: "24px" }}>
        Every piece is wrapped in recycled paper. If anything arrives damaged, reply with a photo within 7
        days and we’ll make it right.
      </Text>
    </EmailLayout>
  );
}
