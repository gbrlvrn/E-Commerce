"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { addCustomerTag, removeCustomerTag } from "../actions";
import { TagForm } from "./tag-form";

export function CustomerTags({
  customerId,
  tags,
  options,
  canWrite,
}: {
  customerId: string;
  tags: string[];
  options: string[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {tags.length === 0 ? <p className="text-sm text-ink-muted">No tags.</p> : null}
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-border py-1 pr-1 pl-3 text-xs"
          >
            {tag}
            {canWrite ? (
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                disabled={removing === tag}
                className="inline-flex size-6 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:focus-ring disabled:opacity-50"
                onClick={async () => {
                  setRemoving(tag);
                  const result = await removeCustomerTag({ customerIds: [customerId], tag });
                  setRemoving(null);
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success(`Removed ${tag}`);
                  router.refresh();
                }}
              >
                <X aria-hidden="true" size={12} strokeWidth={1.5} />
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      {canWrite ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="secondary" size="sm" className="self-start">
              <Plus aria-hidden="true" size={14} strokeWidth={1.5} />
              Add tag
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-2xs">
            <TagForm
              options={options.filter((option) => !tags.includes(option))}
              submitLabel="Add tag"
              onSubmit={(tag) => addCustomerTag({ customerIds: [customerId], tag })}
              onDone={(tag) => {
                setOpen(false);
                toast.success(`Tagged ${tag}`);
                router.refresh();
              }}
              onCancel={() => setOpen(false)}
            />
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}
