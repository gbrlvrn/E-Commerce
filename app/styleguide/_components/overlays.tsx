"use client";

import { Copy, Info, MoreHorizontal, PackageCheck, Pencil, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/popover";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { Section, Specimen } from "./section";

export function Overlays() {
  return (
    <>
      <Section
        id="overlays"
        title="Overlays"
        description="Dialogs and drawers trap focus, close on Esc and return focus to their trigger. Under reduced motion they fade instead of sliding."
      >
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cancel order NC-10234?</DialogTitle>
                <DialogDescription>
                  The customer is emailed and stock for 3 items is returned to inventory. This can’t be
                  undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="ghost">Keep order</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="danger" onClick={() => toast.success("Order NC-10234 cancelled")}>
                    Cancel order
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {(["right", "left", "bottom"] as const).map((side) => (
            <Sheet key={side}>
              <SheetTrigger asChild>
                <Button variant="secondary">Sheet from {side}</Button>
              </SheetTrigger>
              <SheetContent
                side={side}
                title={side === "bottom" ? "Filters" : "Order details"}
                description={side === "bottom" ? "12 products match" : undefined}
                footer={<Button className="w-full">Show 12 products</Button>}
              >
                <p className="p-6 text-sm text-ink-muted">
                  Drawer content scrolls independently while the header and footer stay put.
                </p>
              </SheetContent>
            </Sheet>
          ))}

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="secondary">Popover</Button>
            </PopoverTrigger>
            <PopoverContent>
              <p className="text-sm font-medium">Shipping estimate</p>
              <p className="mt-1 text-sm text-ink-muted">
                Metro Manila orders placed before 2pm ship the same day.
              </p>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" aria-label="Order actions">
                <MoreHorizontal aria-hidden="true" size={20} strokeWidth={1.5} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Order NC-10234</DropdownMenuLabel>
              <DropdownMenuItem>
                <Pencil aria-hidden="true" size={16} strokeWidth={1.5} /> Edit notes
              </DropdownMenuItem>
              <DropdownMenuItem>
                <PackageCheck aria-hidden="true" size={16} strokeWidth={1.5} /> Mark as fulfilled
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Printer aria-hidden="true" size={16} strokeWidth={1.5} /> Print packing slip
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Copy aria-hidden="true" size={16} strokeWidth={1.5} /> Copy order number
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem tone="danger">
                <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} /> Cancel order
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary" size="icon" aria-label="About lifetime value">
                <Info aria-hidden="true" size={20} strokeWidth={1.5} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Total paid across all orders, minus refunds.</TooltipContent>
          </Tooltip>
        </div>

        <Specimen label="Toasts (Sonner): bottom-center on mobile, bottom-right on desktop" className="mt-8">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => toast.success("Added to cart", { description: "Ash glaze mug, 350ml" })}
            >
              Success
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                toast.error("Couldn’t save changes", { description: "Your connection dropped. Try again." })
              }
            >
              Error
            </Button>
            <Button variant="secondary" onClick={() => toast.warning("Only 2 left in stock")}>
              Warning
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                toast("Product archived", {
                  description: "Linen apron, Rust",
                  action: { label: "Undo", onClick: () => toast.info("Product restored") },
                })
              }
            >
              With action
            </Button>
          </div>
        </Specimen>
      </Section>

      <Section id="disclosure" title="Tabs and accordion">
        <div className="grid gap-12 lg:grid-cols-2">
          <Tabs defaultValue="details">
            <TabsList>
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="care">Care</TabsTrigger>
              <TabsTrigger value="shipping">Shipping</TabsTrigger>
              <TabsTrigger value="reviews" disabled>
                Reviews (0)
              </TabsTrigger>
            </TabsList>
            <TabsContent value="details">
              <p className="max-w-prose text-base text-ink-muted">
                Wheel-thrown stoneware with a satin ash glaze. Holds 350ml. Each mug varies slightly in tone
                and size.
              </p>
            </TabsContent>
            <TabsContent value="care">
              <p className="max-w-prose text-base text-ink-muted">
                Dishwasher safe. Avoid sudden temperature changes, like pouring boiling water into a cold mug.
              </p>
            </TabsContent>
            <TabsContent value="shipping">
              <p className="max-w-prose text-base text-ink-muted">
                Ships in 2 business days, wrapped in recycled paper. Free over ₱3,500.
              </p>
            </TabsContent>
          </Tabs>

          <Accordion type="single" collapsible defaultValue="materials">
            <AccordionItem value="materials">
              <AccordionTrigger>Materials</AccordionTrigger>
              <AccordionContent>
                Stoneware clay from Pangasinan, lead-free glaze, fired to 1,240°C.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="dimensions">
              <AccordionTrigger>Dimensions</AccordionTrigger>
              <AccordionContent>9cm tall, 8.5cm across the rim, 380g.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="returns">
              <AccordionTrigger>Returns</AccordionTrigger>
              <AccordionContent>
                Return unused pieces within 30 days. If something arrives chipped, send us a photo and we’ll
                replace it.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </Section>
    </>
  );
}
