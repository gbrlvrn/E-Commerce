"use client";

import { PenLine } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { type ExistingReview, reviewStatusBadge } from "../eligibility";
// Fetched when the dialog first opens, keeping React Hook Form and Zod off the product page's first load.
const ReviewForm = dynamic(() => import("./review-form").then((mod) => mod.ReviewForm), {
  ssr: false,
  loading: () => <p className="py-8 text-sm text-ink-muted">Loading the form…</p>,
});

/** "Write a review" or "Edit your review" with its status, opening the form in a dialog. */
export function ReviewItemButton({
  productId,
  productName,
  existing: initial,
}: {
  productId: string;
  productName: string;
  existing: ExistingReview | null;
}) {
  const [open, setOpen] = useState(false);
  const [existing, setExisting] = useState(initial);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="link">
            <PenLine aria-hidden="true" size={16} strokeWidth={1.5} />
            {existing ? "Edit your review" : "Write a review"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{existing ? "Edit your review" : "Review this piece"}</DialogTitle>
            <DialogDescription>{productName}</DialogDescription>
          </DialogHeader>
          <ReviewForm
            productId={productId}
            existing={existing}
            onCancel={() => setOpen(false)}
            onSaved={(review) => {
              setExisting(review);
              setOpen(false);
              toast.success(existing ? "Changes saved" : "Thanks for your review", {
                description: "It will appear once the studio has checked it.",
              });
            }}
          />
        </DialogContent>
      </Dialog>
      {existing ? (
        <Badge tone={reviewStatusBadge[existing.status].tone}>
          {reviewStatusBadge[existing.status].label}
        </Badge>
      ) : null}
    </div>
  );
}
