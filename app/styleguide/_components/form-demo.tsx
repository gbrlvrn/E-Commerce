"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { Controller, type FieldErrors } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { FormErrorSummary, type FormErrorSummaryItem } from "@/components/ui/form-error-summary";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput, PasswordStrengthMeter } from "@/components/ui/password-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useZodForm } from "@/lib/forms";
import {
  contactSchema,
  contactTopics,
  type ContactInput,
  type ContactValues,
} from "@/lib/validations/contact";

import { Section, Specimen } from "./section";

const fieldOrder: (keyof ContactInput)[] = ["name", "email", "topic", "message"];
const ids: Record<string, string> = {
  name: "contact-name",
  email: "contact-email",
  topic: "contact-topic",
  message: "contact-message",
};

function summarize(errors: FieldErrors<ContactInput>): FormErrorSummaryItem[] {
  return fieldOrder.flatMap((name) => {
    const message = errors[name]?.message;
    return message ? [{ id: ids[name] ?? name, message: String(message) }] : [];
  });
}

export function FormDemo() {
  const [sent, setSent] = useState<ContactValues | null>(null);
  const [password, setPassword] = useState("");
  const form = useZodForm(contactSchema, {
    defaultValues: { name: "", email: "", message: "", subscribe: false, company: "" },
  });
  const { register, control, handleSubmit, formState, reset } = form;
  const { errors, isSubmitting, submitCount } = formState;

  const onSubmit = async (values: ContactValues) => {
    // The styleguide validates in the browser only. The real contact page
    // re-validates the same schema in a Server Action (Phase 3).
    await new Promise((resolve) => setTimeout(resolve, 600));
    setSent(values);
    reset();
  };

  return (
    <Section
      id="forms"
      title="Form validation"
      description="Validates on blur, then on every keystroke once a field has an error. On submit, focus moves to the first problem and a summary lists them all. The button is never disabled to signal invalid input."
    >
      <div className="grid gap-12 lg:grid-cols-[1fr_320px]">
        {sent ? (
          <div
            role="status"
            className="flex flex-col items-start gap-4 rounded-md border border-border bg-surface p-8"
          >
            <CircleCheck aria-hidden="true" size={24} strokeWidth={1.5} className="text-success" />
            <div>
              <p className="text-lg font-medium">
                Thanks, {sent.name.split(" ")[0]}. Your message passed validation.
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Normalized email: <span className="font-mono">{sent.email}</span>
              </p>
            </div>
            <Button variant="secondary" onClick={() => setSent(null)}>
              Write another message
            </Button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-6"
            aria-label="Contact the studio"
          >
            <FormErrorSummary errors={summarize(errors)} submitCount={submitCount} />
            <div className="grid gap-6 sm:grid-cols-2">
              <Field id={ids.name} label="Your name" error={errors.name?.message} required>
                {(props) => <Input autoComplete="name" {...props} {...register("name")} />}
              </Field>
              <Field id={ids.email} label="Email" error={errors.email?.message} required>
                {(props) => <Input type="email" autoComplete="email" {...props} {...register("email")} />}
              </Field>
            </div>
            <Controller
              control={control}
              name="topic"
              render={({ field }) => (
                <Field id={ids.topic} label="What is this about?" error={errors.topic?.message} required>
                  {(props) => (
                    <Select value={field.value ?? ""} onValueChange={field.onChange}>
                      <SelectTrigger {...props} ref={field.ref} onBlur={field.onBlur}>
                        <SelectValue placeholder="Choose a topic" />
                      </SelectTrigger>
                      <SelectContent>
                        {contactTopics.map((topic) => (
                          <SelectItem key={topic.value} value={topic.value}>
                            {topic.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Field>
              )}
            />
            <Field
              id={ids.message}
              label="Message"
              description="Include your order number if it’s about an order."
              error={errors.message?.message}
              required
            >
              {(props) => <Textarea rows={5} {...props} {...register("message")} />}
            </Field>
            {/* Honeypot: hidden from people and assistive tech, tempting to bots. */}
            <div aria-hidden="true" className="sr-only">
              <label htmlFor="contact-company">Company</label>
              <input id="contact-company" tabIndex={-1} autoComplete="off" {...register("company")} />
            </div>
            <Controller
              control={control}
              name="subscribe"
              render={({ field }) => (
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="contact-subscribe"
                    checked={field.value}
                    onCheckedChange={(value) => field.onChange(value === true)}
                  />
                  <Label htmlFor="contact-subscribe">Send me the occasional studio letter</Label>
                </div>
              )}
            />
            <div>
              <Button type="submit" variant="accent" size="lg" loading={isSubmitting}>
                Send message
              </Button>
            </div>
          </form>
        )}

        <Specimen label="Password with strength meter">
          <Field
            id="sg-password"
            label="New password"
            description="At least 8 characters, with a letter and a number."
          >
            {(props) => (
              <div className="flex flex-col gap-2">
                <PasswordInput
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  {...props}
                />
                <PasswordStrengthMeter password={password} />
              </div>
            )}
          </Field>
        </Specimen>
      </div>
    </Section>
  );
}
