"use client";

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useSupplierOptions } from "../hooks/use-purchasing";
import {
  INVOICE_STATUS_LABELS,
  MATCH_LABELS,
  ORDER_STATUS_LABELS,
  RECEIPT_STATUS_LABELS,
  RETURN_STATUS_LABELS,
  type InvoiceStatus,
  type MatchStatus,
  type OrderStatus,
  type ReceiptStatus,
  type ReturnStatus,
} from "../types";

export const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");

/** "Nov 11, 2026". */
export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-PH", { dateStyle: "medium" }) : "—";
/** "Nov 11, 2026, 3:04 PM". */
export const formatWhen = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : null;
/** An ISO date as a date field's value: "2026-11-11". */
export const toDateInput = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");
/** Today in local time, as a date field's value. */
export const todayInput = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const PESOS = /^\d{1,9}(\.\d{1,2})?$/;
/** Null when the peso amount typed is fine (or blank); otherwise what to show. */
export const pesosProblem = (value: string) =>
  !value.trim() || PESOS.test(value.trim().replace(/,/g, "")) ? null : "Like 32.50";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const variant =
    status === "ORDERED"
      ? "default"
      : status === "PARTIALLY_RECEIVED" || status === "RECEIVED"
        ? "secondary"
        : "outline";
  return <Badge variant={variant}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

export function ReceiptStatusBadge({ status }: { status: ReceiptStatus }) {
  return <Badge variant={status === "CONFIRMED" ? "secondary" : "outline"}>{RECEIPT_STATUS_LABELS[status]}</Badge>;
}

export function InvoiceStatusBadge({ status, overdue = false }: { status: InvoiceStatus; overdue?: boolean }) {
  if (overdue) return <Badge variant="destructive">Overdue</Badge>;
  const variant = status === "UNPAID" ? "default" : status === "VOID" ? "outline" : "secondary";
  return <Badge variant={variant}>{INVOICE_STATUS_LABELS[status]}</Badge>;
}

export function ReturnStatusBadge({ status }: { status: ReturnStatus }) {
  const variant = status === "SENT" ? "default" : status === "SETTLED" ? "secondary" : "outline";
  return <Badge variant={variant}>{RETURN_STATUS_LABELS[status]}</Badge>;
}

export function MatchBadge({ status }: { status: MatchStatus | null }) {
  if (!status) return null;
  return <Badge variant={status === "MATCHED" ? "secondary" : "destructive"}>{MATCH_LABELS[status]}</Badge>;
}

/** A labelled select of simple options. */
export function Choice({
  label,
  value,
  onChange,
  items,
  className,
  disabled,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string }[];
  className?: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <Select items={items} value={value} onValueChange={(v) => v && onChange(v)} disabled={disabled}>
      <SelectTrigger aria-label={label} className={cn("w-44", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((i) => (
            <SelectItem key={i.value} value={i.value}>
              {i.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export const ALL = "ALL";

/** Active suppliers to choose from; with `all`, an "All suppliers" option first (for filters). */
export function SupplierSelect({
  value,
  onChange,
  all = false,
  className,
  disabled,
}: {
  value: string;
  onChange: (id: string) => void;
  all?: boolean;
  className?: string;
  disabled?: boolean;
}) {
  const { suppliers } = useSupplierOptions();
  const items = [
    ...(all ? [{ value: ALL, label: "All suppliers" }] : []),
    ...suppliers.map((s) => ({ value: s.id, label: s.code ? `${s.name} (${s.code})` : s.name })),
  ];
  return (
    <Choice
      label="Supplier"
      value={value}
      onChange={onChange}
      items={items}
      className={className}
      disabled={disabled}
      placeholder="Choose a supplier"
    />
  );
}

/** A peso amount typed as text ("32.50"). */
export function PesoInput({
  value,
  onChange,
  label,
  invalid,
  className,
  placeholder = "0.00",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  invalid?: boolean;
  className?: string;
  placeholder?: string;
}) {
  return (
    <InputGroup className={cn("w-32", className)}>
      <InputGroupAddon>
        <InputGroupText>₱</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        aria-label={label}
        inputMode="decimal"
        placeholder={placeholder}
        value={value}
        aria-invalid={invalid || !!pesosProblem(value)}
        onChange={(e) => onChange(e.target.value)}
      />
    </InputGroup>
  );
}

/** A quantity typed as text, with its unit. */
export function QuantityInput({
  value,
  onChange,
  unit,
  label,
  invalid,
  className,
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  unit: { symbol: string; precision: number };
  label: string;
  invalid?: boolean;
  className?: string;
  /** So a scan can jump to it. */
  id?: string;
}) {
  return (
    <InputGroup className={cn("w-28", className)}>
      <InputGroupInput
        id={id}
        aria-label={label}
        inputMode={unit.precision ? "decimal" : "numeric"}
        value={value}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupText>{unit.symbol}</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  );
}

/** A list page's search box (a document number, or text), backed by the URL's `q`. Esc clears it. */
export function DocSearch({
  search,
  placeholder,
}: {
  search: { text: string; setText: (text: string) => void };
  placeholder: string;
}) {
  return (
    <InputGroup className="sm:w-56">
      <InputGroupInput
        value={search.text}
        onChange={(e) => search.setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && search.text) {
            e.preventDefault();
            search.setText("");
          }
        }}
        placeholder={placeholder}
        aria-label={`Search by ${placeholder}`}
      />
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      {search.text && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => search.setText("")}>
            <X />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

/** Who did what, when: a document's history, oldest first. Steps without a date are left out. */
export function Timeline({ steps }: { steps: { label: string; by?: { name: string } | null; at: string | null }[] }) {
  return (
    <ol className="flex flex-col gap-1 text-xs text-muted-foreground">
      {steps
        .filter((s) => s.at)
        .map((s) => (
          <li key={s.label}>
            {s.label}
            {s.by && ` by ${s.by.name}`}, {formatWhen(s.at)}
          </li>
        ))}
    </ol>
  );
}

/** A small titled block inside a document sheet. */
export function SheetSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
