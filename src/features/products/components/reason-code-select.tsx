"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { REASON_CODES, type StockReasonCode } from "../types";

const ITEMS = REASON_CODES.map((r) => ({ value: r.value, label: r.label }));

/**
 * Why stock was corrected by hand, from a fixed list (Damaged, Missing,
 * Expired, Correction, Found, Other), so adjustments can be added up by
 * reason. The free-text note next to it says the rest.
 */
export function ReasonCodeSelect({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: StockReasonCode | null;
  onChange: (value: StockReasonCode) => void;
  invalid?: boolean;
}) {
  return (
    <Select items={ITEMS} value={value} onValueChange={(next) => next && onChange(next as StockReasonCode)}>
      <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
        <SelectValue placeholder="Choose a reason" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {REASON_CODES.map((r) => (
            <SelectItem key={r.value} value={r.value}>
              <span className="flex flex-col">
                <span>{r.label}</span>
                <span className="text-xs text-muted-foreground">{r.description}</span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
