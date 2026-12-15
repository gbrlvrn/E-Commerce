"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { useTableUrl } from "./use-table-url";

const ALL = "all";

/** A single-choice filter bound to one URL parameter. */
export function SelectFilter({
  param,
  label,
  options,
  allLabel,
}: {
  param: string;
  label: string;
  options: readonly { value: string; label: string }[];
  allLabel: string;
}) {
  const { params, update } = useTableUrl();
  const value = params.get(param) ?? ALL;
  return (
    <Select value={value} onValueChange={(next) => update({ [param]: next === ALL ? null : next })}>
      <SelectTrigger aria-label={label} className="w-full sm:w-[12rem]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
