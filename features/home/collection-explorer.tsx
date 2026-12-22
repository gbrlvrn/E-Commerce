"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import type { ReactNode } from "react";

interface CollectionOption {
  slug: string;
  name: string;
  count: number;
  content: ReactNode;
}

/** Server-rendered catalog panels inside a keyboard-accessible collection switcher. */
export function CollectionExplorer({ collections }: { collections: CollectionOption[] }) {
  const first = collections[0];
  if (!first) return null;

  return (
    <TabsPrimitive.Root defaultValue={first.slug}>
      <TabsPrimitive.List
        aria-label="Choose a collection"
        className="mb-8 flex w-fit max-w-full flex-wrap gap-1 rounded-lg border border-border bg-surface-muted p-1"
      >
        {collections.map((collection) => (
          <TabsPrimitive.Trigger
            key={collection.slug}
            value={collection.slug}
            className="inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:focus-ring data-[state=active]:bg-ink data-[state=active]:text-surface"
          >
            {collection.name}
            <span aria-hidden="true" className="text-xs tabular">
              {collection.count}
            </span>
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {collections.map((collection) => (
        <TabsPrimitive.Content
          key={collection.slug}
          value={collection.slug}
          className="collection-panel rounded-lg outline-none focus-visible:focus-ring"
        >
          {collection.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
