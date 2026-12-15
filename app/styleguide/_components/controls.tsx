"use client";

import { ArrowRight, Heart, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge, ORDER_STATUSES, OrderStatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, RadioGroup, RadioGroupItem, Switch } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { Section, Specimen } from "./section";

const variants = ["primary", "accent", "secondary", "ghost", "danger", "link"] as const;

export function Controls() {
  const [quantity, setQuantity] = useState(2);
  const [checked, setChecked] = useState<boolean | "indeterminate">("indeterminate");

  return (
    <>
      <Section
        id="buttons"
        title="Buttons"
        description="Primary is ink. Accent is reserved for the one key action per view. Labels say what happens. Buttons press to 0.98 and always show a focus ring."
      >
        <div className="flex flex-col gap-8">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="font-mono text-xs text-ink-muted">
                  <th scope="col" className="pr-6 pb-3 font-normal">
                    Variant
                  </th>
                  <th scope="col" className="pr-6 pb-3 font-normal">
                    Default
                  </th>
                  <th scope="col" className="pr-6 pb-3 font-normal">
                    Disabled
                  </th>
                  <th scope="col" className="pb-3 font-normal">
                    Loading
                  </th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant) => (
                  <tr key={variant}>
                    <th scope="row" className="pr-6 pb-3 font-mono text-xs font-normal text-ink-muted">
                      {variant}
                    </th>
                    <td className="pr-6 pb-3">
                      <Button variant={variant}>
                        {variant === "danger" ? "Delete product" : "Save changes"}
                      </Button>
                    </td>
                    <td className="pr-6 pb-3">
                      <Button variant={variant} disabled>
                        Save changes
                      </Button>
                    </td>
                    <td className="pb-3">
                      <Button variant={variant} loading>
                        Save changes
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Specimen label="Sizes: sm 32 · md 44 · lg 48 · icon 44">
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">Apply</Button>
              <Button size="md">Continue to payment</Button>
              <Button size="lg" variant="accent">
                <ShoppingBag aria-hidden="true" size={16} strokeWidth={1.5} /> Add to cart
              </Button>
              <Button size="icon" variant="secondary" aria-label="Add to wishlist">
                <Heart aria-hidden="true" size={20} strokeWidth={1.5} />
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="Remove item">
                <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
              </Button>
              <Button variant="link">
                View all orders <ArrowRight aria-hidden="true" size={16} strokeWidth={1.5} />
              </Button>
            </div>
          </Specimen>
        </div>
      </Section>

      <Section
        id="inputs"
        title="Form controls"
        description="Labels sit above controls. Errors appear under the field with an icon and text, linked by aria-describedby. Inputs are 16px on mobile so iOS doesn't zoom."
      >
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <Field label="Email" description="We send order updates here.">
              {(props) => (
                <Input type="email" placeholder="you@example.com" autoComplete="email" {...props} />
              )}
            </Field>
            <Field label="Postal code" error="Philippine postal codes have 4 digits, like 1634" required>
              {(props) => <Input inputMode="numeric" defaultValue="163" {...props} />}
            </Field>
            <Field label="Order number" description="Read-only once an order is placed.">
              {(props) => <Input disabled defaultValue="NC-10234" className="font-mono" {...props} />}
            </Field>
            <Field label="Gift note" description="Printed on the packing slip. 200 characters max.">
              {(props) => <Textarea placeholder="Happy housewarming, Lia!" {...props} />}
            </Field>
            <Field label="Province">
              {(props) => (
                <Select>
                  <SelectTrigger {...props}>
                    <SelectValue placeholder="Choose a province" />
                  </SelectTrigger>
                  <SelectContent>
                    {["Metro Manila", "Cebu", "Davao del Sur", "Benguet", "Iloilo"].map((province) => (
                      <SelectItem key={province} value={province}>
                        {province}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          </div>

          <div className="flex flex-col gap-8">
            <Specimen label="Checkbox: unchecked · checked · indeterminate · disabled">
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-c1" />
                  <Label htmlFor="sg-c1">In stock only</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-c2" defaultChecked />
                  <Label htmlFor="sg-c2">Stoneware</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-c3" checked={checked} onCheckedChange={setChecked} />
                  <Label htmlFor="sg-c3">Select all orders</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox id="sg-c4" disabled />
                  <Label htmlFor="sg-c4">Gift wrap (unavailable for linen)</Label>
                </div>
              </div>
            </Specimen>
            <Specimen label="Radio group">
              <RadioGroup defaultValue="standard" aria-label="Shipping method">
                {[
                  { value: "standard", label: "Standard, 3–5 business days" },
                  { value: "express", label: "Express, next business day (Metro Manila)" },
                  { value: "pickup", label: "Studio pickup, Quezon City" },
                ].map((option) => (
                  <div key={option.value} className="flex items-center gap-3">
                    <RadioGroupItem id={`sg-r-${option.value}`} value={option.value} />
                    <Label htmlFor={`sg-r-${option.value}`}>{option.label}</Label>
                  </div>
                ))}
              </RadioGroup>
            </Specimen>
            <Specimen label="Switch">
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <Switch id="sg-s1" defaultChecked />
                  <Label htmlFor="sg-s1">Product is published</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Switch id="sg-s2" disabled />
                  <Label htmlFor="sg-s2">Discount active (expired)</Label>
                </div>
              </div>
            </Specimen>
            <Specimen label="Quantity stepper: clamps to stock (5)">
              <div className="flex flex-wrap items-center gap-4">
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  max={5}
                  label="Quantity for Ash glaze mug"
                />
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  max={5}
                  size="sm"
                  label="Quantity for Ash glaze mug, compact"
                />
                <QuantityStepper
                  value={1}
                  onChange={() => undefined}
                  max={1}
                  disabled
                  label="Quantity, sold out"
                />
              </div>
            </Specimen>
          </div>
        </div>
      </Section>

      <Section
        id="badges"
        title="Badges"
        description="Soft semantic backgrounds with dark text. Status always appears as a word, never color alone."
      >
        <div className="flex flex-col gap-6">
          <Specimen label="Order status">
            <div className="flex flex-wrap gap-2">
              {ORDER_STATUSES.map((status) => (
                <OrderStatusBadge key={status} status={status} />
              ))}
            </div>
          </Specimen>
          <Specimen label="Tones">
            <div className="flex flex-wrap gap-2">
              <Badge>Draft</Badge>
              <Badge tone="outline">Archived</Badge>
              <Badge tone="accent">
                <Plus aria-hidden="true" size={12} strokeWidth={2} /> New
              </Badge>
              <Badge tone="success">VIP</Badge>
              <Badge tone="warning">Only 3 left</Badge>
              <Badge tone="danger">At risk</Badge>
              <Badge tone="info">Wholesale</Badge>
            </div>
          </Specimen>
        </div>
      </Section>
    </>
  );
}
