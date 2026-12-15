"use client";

import { Bookmark, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { deleteView, saveView } from "@/features/admin/table/view-actions";
import { type SavedView, type TableKey, viewQuery } from "@/features/admin/table/views";

import { useTableUrl } from "./use-table-url";

/** Personal saved views: a name for the current filters, sort, page size and columns. */
export function SavedViewsMenu({ tableKey, views: initial }: { tableKey: TableKey; views: SavedView[] }) {
  const { params, replaceQuery } = useTableUrl();
  const [views, setViews] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const current = viewQuery(params.toString());
  const active = views.find((view) => view.query === current);

  const save = () =>
    startTransition(async () => {
      // Read the address bar, not the hook: hidden columns update it without a navigation.
      const result = await saveView({ tableKey, name, query: window.location.search.slice(1) });
      if (!result.ok) {
        setError(result.fieldErrors?.name?.[0] ?? result.error);
        return;
      }
      setViews(result.data);
      setSaving(false);
      toast.success(`Saved view “${name.trim()}”`);
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm">
            <Bookmark aria-hidden="true" size={16} strokeWidth={1.5} />
            {active ? active.name : "Views"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-[240px]">
          <DropdownMenuLabel>Saved views</DropdownMenuLabel>
          {views.length === 0 ? (
            <p className="px-2 py-2 text-sm text-ink-muted">None yet. Filter the table, then save it here.</p>
          ) : (
            views.map((view) => (
              <div key={view.id} className="flex items-center gap-1">
                <DropdownMenuItem className="flex-1" onSelect={() => replaceQuery(view.query)}>
                  {view.name}
                </DropdownMenuItem>
                <DropdownMenuItem
                  tone="danger"
                  aria-label={`Delete view ${view.name}`}
                  onSelect={() =>
                    startTransition(async () => {
                      const result = await deleteView({ tableKey, id: view.id });
                      if (result.ok) setViews(result.data);
                      else toast.error(result.error);
                    })
                  }
                >
                  <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
                </DropdownMenuItem>
              </div>
            ))
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => {
              setName(active?.name ?? "");
              setError(undefined);
              setSaving(true);
            }}
          >
            Save current view…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={saving} onOpenChange={setSaving}>
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
            className="flex flex-col gap-6"
          >
            <DialogHeader>
              <DialogTitle>Save this view</DialogTitle>
              <DialogDescription>
                Keeps the current filters, search, sort, page size and columns. Only you see your views.
                Saving with an existing name replaces it.
              </DialogDescription>
            </DialogHeader>
            <Field label="Name" error={error} required>
              {(control) => (
                <Input
                  {...control}
                  value={name}
                  maxLength={40}
                  autoFocus
                  onChange={(event) => {
                    setName(event.target.value);
                    setError(undefined);
                  }}
                />
              )}
            </Field>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSaving(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={pending}>
                Save view
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
