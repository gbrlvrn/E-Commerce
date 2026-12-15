"use client";

import { type ComponentProps, type KeyboardEvent, type Ref, useId, useRef, useState } from "react";

import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface Mentionable {
  id: string;
  name: string;
  email: string;
}

/** The "@query" just before the caret, if the person is typing a mention. */
function activeMention(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const match = /(?:^|[^\p{L}\p{N}@])@([\p{L}][\p{L} .'-]{0,30})?$/u.exec(before);
  if (!match) return null;
  const query = match[1] ?? "";
  return { start: caret - query.length - 1, query };
}

/**
 * A textarea that suggests staff after "@" (a combobox, per the ARIA pattern):
 * arrows move, Enter or Tab inserts "@Full Name", Escape closes. The server
 * reads mentions from the text, so typing the full name by hand works too.
 */
export function MentionTextarea({
  value,
  onChange,
  onBlur,
  staff,
  ref,
  ...props
}: Omit<ComponentProps<"textarea">, "value" | "onChange" | "ref"> & {
  value: string;
  onChange: (value: string) => void;
  staff: Mentionable[];
  ref?: Ref<HTMLTextAreaElement>;
}) {
  const listId = useId();
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const [mention, setMention] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);

  const matches = mention
    ? staff.filter((member) => member.name.toLowerCase().startsWith(mention.query.toLowerCase())).slice(0, 6)
    : [];
  const open = mention !== null && matches.length > 0;
  const activeIndex = Math.min(active, Math.max(matches.length - 1, 0));

  function track(element: HTMLTextAreaElement) {
    const next = activeMention(element.value, element.selectionStart);
    setMention(next);
    if (next?.query !== mention?.query) setActive(0);
  }

  function insert(member: Mentionable) {
    const element = textarea.current;
    if (!element || !mention) return;
    const end = mention.start + 1 + mention.query.length;
    const inserted = `@${member.name} `;
    const next = value.slice(0, mention.start) + inserted + value.slice(end);
    onChange(next);
    setMention(null);
    const caret = mention.start + inserted.length;
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(caret, caret);
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + step + matches.length) % matches.length);
    } else if (event.key === "Enter" || event.key === "Tab") {
      const member = matches[activeIndex];
      if (member) {
        event.preventDefault();
        insert(member);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setMention(null);
    }
  }

  return (
    <div className="relative">
      <Textarea
        {...props}
        ref={(element) => {
          textarea.current = element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        onChange={(event) => {
          onChange(event.target.value);
          track(event.target);
        }}
        onKeyDown={onKeyDown}
        onClick={(event) => track(event.currentTarget)}
        onBlur={(event) => {
          setMention(null);
          onBlur?.(event);
        }}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Staff to mention"
        hidden={!open}
        className="absolute inset-x-0 top-full z-30 mt-1 max-h-[16rem] overflow-y-auto rounded-sm border border-border bg-surface p-1 shadow-float"
      >
        {matches.map((member, index) => (
          <li
            key={member.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // mousedown, not click: the textarea must keep focus.
            onMouseDown={(event) => {
              event.preventDefault();
              insert(member);
            }}
            className={cn(
              "flex cursor-pointer flex-col rounded-xs px-3 py-2 text-sm",
              index === activeIndex ? "bg-surface-muted" : "hover:bg-surface-muted",
            )}
          >
            <span className="font-medium">{member.name}</span>
            <span className="text-xs text-ink-muted">{member.email}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
