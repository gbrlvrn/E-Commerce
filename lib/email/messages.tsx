import "server-only";

import type { ReactElement } from "react";
import { render } from "react-email";

import type { EmailMessage } from "./send";
import { BackInStockEmail, type BackInStockEmailData } from "./templates/back-in-stock";
import { type ContactEmailData, ContactMessageEmail } from "./templates/contact-message";
import { OrderConfirmationEmail, type OrderEmailData } from "./templates/order-confirmation";
import { PasswordResetEmail } from "./templates/password-reset";
import { ShippingUpdateEmail, type ShippingEmailData } from "./templates/shipping-update";
import { type InviteEmailData, StaffInviteEmail } from "./templates/staff-invite";
import { type MentionEmailData, StaffMentionEmail } from "./templates/staff-mention";

/** Renders a template to HTML and a plain-text alternative. */
async function build(subject: string, element: ReactElement): Promise<Omit<EmailMessage, "to">> {
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  return { subject, html, text };
}

export function passwordResetEmail(name: string, url: string) {
  return build("Reset your Nord & Clay password", <PasswordResetEmail name={name} url={url} />);
}

export function orderConfirmationEmail(order: OrderEmailData) {
  return build(`Order ${order.number} confirmed`, <OrderConfirmationEmail order={order} />);
}

export function shippingUpdateEmail(order: ShippingEmailData) {
  return build(`Order ${order.number} has shipped`, <ShippingUpdateEmail order={order} />);
}

export function contactMessageEmail(data: ContactEmailData) {
  return build(`[Contact] ${data.topic} from ${data.name}`, <ContactMessageEmail data={data} />);
}

export function staffMentionEmail(data: MentionEmailData) {
  return build(`${data.authorName} mentioned you: ${data.customerName}`, <StaffMentionEmail data={data} />);
}

export function staffInviteEmail(data: InviteEmailData) {
  return build("You’re invited to the Nord & Clay team", <StaffInviteEmail data={data} />);
}

export function backInStockEmail(data: BackInStockEmailData) {
  return build(`${data.productName} is back in stock`, <BackInStockEmail data={data} />);
}
