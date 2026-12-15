"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { contactMessageEmail } from "@/lib/email/messages";
import { sendEmail } from "@/lib/email/send";
import { clientIp, rateLimit, retryMessage } from "@/lib/rate-limit";
import { fail, ok, type Result } from "@/lib/result";
import { site } from "@/lib/site";
import {
  type ContactMessageInput,
  contactMessageSchema,
  contactTopics,
} from "@/lib/validations/contact-message";
import { getStoreSettings } from "@/features/admin/settings/queries";

type ContactField = "name" | "email" | "topic" | "orderNumber" | "message";

/**
 * Emails a contact form message to the studio inbox, with Reply-To set to the
 * sender so staff answer from their mail client. Messages are not stored.
 */
export async function sendContactMessage(
  input: ContactMessageInput,
): Promise<Result<{ name: string }, ContactField>> {
  const parsed = contactMessageSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "Check the highlighted fields.",
      z.flattenError(parsed.error).fieldErrors as Record<ContactField, string[]>,
    );
  }
  const values = parsed.data;
  // Bots fill the hidden field; tell them it worked and send nothing.
  if (values.website) return ok({ name: values.name });

  const limit = await rateLimit("contact", clientIp(await headers()));
  if (!limit.success) return fail(retryMessage(limit.retryAfter));

  const topic = contactTopics.find((candidate) => candidate.value === values.topic)?.label ?? "Message";
  try {
    const message = await contactMessageEmail({
      name: values.name,
      email: values.email,
      topic,
      orderNumber: values.orderNumber || null,
      message: values.message,
    });
    // The inbox is set in admin settings; the published address stays the fallback.
    const { supportEmail } = await getStoreSettings();
    await sendEmail({ to: supportEmail, replyTo: values.email, ...message });
  } catch (error) {
    console.error("[contact] sending failed", error);
    return fail(`Your message didn’t send. Try again, or email us directly at ${site.email}.`);
  }
  return ok({ name: values.name });
}
