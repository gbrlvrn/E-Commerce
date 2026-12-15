"use client";

import { CircleCheck } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useZodForm } from "@/lib/forms";
import { transitions } from "@/lib/motion";
import { contactMessageSchema, contactTopics } from "@/lib/validations/contact-message";

import { sendContactMessage } from "./actions";

const fields = ["name", "email", "topic", "orderNumber", "message"] as const;

type ContactTopic = (typeof contactTopics)[number]["value"];

/**
 * The form pre-filled from the URL, so "Write to the studio" on an order page
 * opens it with the topic and order number set. Render inside Suspense.
 */
export function ContactFormFromUrl() {
  const params = useSearchParams();
  const topic = contactTopics.find((option) => option.value === params.get("topic"))?.value;
  const order = params.get("order") ?? "";
  return <ContactForm topic={topic} orderNumber={/^NC-\d{1,8}$/.test(order) ? order : ""} />;
}

export function ContactForm({
  topic: initialTopic,
  orderNumber = "",
}: {
  topic?: ContactTopic;
  orderNumber?: string;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(contactMessageSchema, {
    defaultValues: { name: "", email: "", topic: initialTopic, orderNumber, message: "", website: "" },
  });
  // useWatch subscribes properly under the React Compiler; watch() would be memoized away.
  const topic = useWatch({ control, name: "topic" });

  return (
    <AnimatePresence mode="wait" initial={false}>
      {sentTo ? (
        <m.div
          key="sent"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transitions.base}
          role="status"
          className="flex items-start gap-3 rounded-md border border-border bg-surface p-6"
        >
          <CircleCheck
            aria-hidden="true"
            size={24}
            strokeWidth={1.5}
            className="mt-px shrink-0 text-success"
          />
          <p className="text-base">
            Thanks, {sentTo.split(" ")[0]}. Your message is with us and we’ll reply within two working days.
          </p>
        </m.div>
      ) : (
        <m.form
          key="form"
          exit={{ opacity: 0 }}
          transition={transitions.fast}
          noValidate
          className="flex flex-col gap-6"
          onSubmit={handleSubmit(async (values) => {
            setServerError(null);
            const result = await sendContactMessage(values);
            if (result.ok) {
              setSentTo(result.data.name);
              return;
            }
            let focused = false;
            for (const field of fields) {
              const message = result.fieldErrors?.[field]?.[0];
              if (!message) continue;
              setError(field, { message }, { shouldFocus: !focused });
              focused = true;
            }
            if (!focused) setServerError(result.error);
          })}
        >
          {serverError ? <FormAlert>{serverError}</FormAlert> : null}
          {/* Honeypot: hidden from people, filled in by bots. */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="sr-only"
            {...register("website")}
          />

          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Name" required error={errors.name?.message}>
              {(props) => <Input {...props} autoComplete="name" {...register("name")} />}
            </Field>
            <Field label="Email" required error={errors.email?.message}>
              {(props) => <Input {...props} type="email" autoComplete="email" {...register("email")} />}
            </Field>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="What’s it about?" required error={errors.topic?.message}>
              {(props) => (
                <Controller
                  control={control}
                  name="topic"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger {...props} ref={field.ref} onBlur={field.onBlur}>
                        <SelectValue placeholder="Choose a topic" />
                      </SelectTrigger>
                      <SelectContent>
                        {contactTopics.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </Field>
            {topic === "order" ? (
              <Field
                label="Order number"
                description="Optional, like NC-10482"
                error={errors.orderNumber?.message}
              >
                {(props) => <Input {...props} autoCapitalize="characters" {...register("orderNumber")} />}
              </Field>
            ) : null}
          </div>

          <Field label="Message" required error={errors.message?.message}>
            {(props) => <Textarea {...props} rows={6} {...register("message")} />}
          </Field>

          <Button type="submit" variant="accent" size="lg" loading={isSubmitting} className="self-start">
            Send message
          </Button>
        </m.form>
      )}
    </AnimatePresence>
  );
}
