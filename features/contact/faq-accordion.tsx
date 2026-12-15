"use client";

import { ChevronDown } from "lucide-react";
import { Accordion } from "radix-ui";

import type { Faq } from "@/lib/content/pages";

export function FaqAccordion({ topic, items }: { topic: string; items: Faq[] }) {
  return (
    <Accordion.Root type="multiple" className="flex flex-col border-t border-border">
      {items.map((item, index) => (
        <Accordion.Item key={item.question} value={`${topic}-${index}`} className="border-b border-border">
          <Accordion.Header>
            <Accordion.Trigger className="group flex min-h-touch w-full items-center justify-between gap-4 py-4 text-left text-base text-ink hover:text-ink-muted focus-visible:focus-ring">
              {item.question}
              <ChevronDown
                aria-hidden="true"
                size={20}
                strokeWidth={1.5}
                className="shrink-0 text-ink-muted transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
              />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down motion-reduce:animate-none">
            <p className="max-w-prose pb-6 text-base text-ink-muted">{item.answer}</p>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
