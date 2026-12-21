import "server-only";

import { env, isServiceConfigured, serviceEnv } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Where replies go, e.g. the customer who filled in the contact form. */
  replyTo?: string;
}

/**
 * Sends a transactional email through Resend's REST API. Without Resend keys
 * the message is printed to the server console instead, so flows like
 * password reset can be tried locally and in the end-to-end tests (a local
 * production build). On Vercel production, missing Resend configuration
 * disables delivery: attempts fail without logging message contents or
 * reporting unsent messages as delivered. Templates live in
 * lib/email/templates and are rendered by lib/email/messages.tsx.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!isServiceConfigured("email")) {
    if (env.VERCEL_ENV === "production") {
      throw new Error("Email delivery is disabled: set RESEND_API_KEY and EMAIL_FROM to enable it.");
    }
    console.warn(
      `\n[email:dev] To: ${message.to}\n[email:dev] Subject: ${message.subject}\n${message.text}\n`,
    );
    return;
  }

  const { RESEND_API_KEY, EMAIL_FROM } = serviceEnv("email");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend rejected the email (${response.status}): ${await response.text()}`);
  }
}
