"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { customerHooks } from "@/features/customers/hooks/use-customers";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import { useMyLocations } from "@/features/locations/hooks/use-locations";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { PAYMENT_LABELS, STATUS_LABELS } from "@/features/register/types";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PERIOD,
  formatCustomRange,
  fromDateKey,
  METHOD_OPTIONS,
  PERIODS,
  STATUS_OPTIONS,
  toDateKey,
  type SalesFilters,
} from "../lib/filters";

type FilterProps = {
  filters: SalesFilters;
  onChange: (patch: Partial<SalesFilters>) => void;
  isAdmin: boolean;
};

const ALL = "ALL";

/** The staff a cashier filter can pick from (admins only; up to 100). */
function useCashiers(isAdmin: boolean) {
  const { data } = useEmployees({ pageSize: 100 }, isAdmin);
  return (data?.items ?? []).map((e) => ({
    value: e.id,
    label: e.status === "DISABLED" ? `${e.name || e.email} (disabled)` : e.name || e.email,
  }));
}

/** Where sales can be filtered to: only worth offering when there's more than one. */
function useLocationOptions() {
  const { data = [] } = useMyLocations();
  return data.length > 1 ? data.map((l) => ({ value: l.id, label: l.name })) : [];
}

/**
 * Period, custom dates, status, cashier (admins), customer, location (when
 * there's more than one) and payment method, with a
 * chip for each active filter. From `sm` up it's a toolbar; on phones the
 * controls move into a Filters sheet and only the chips stay on the page.
 */
export function SalesFilterBar({
  filters,
  onChange,
  onClear,
  isAdmin,
  activeCount,
  trailing,
}: FilterProps & { onClear: () => void; activeCount: number; trailing?: React.ReactNode }) {
  const cashiers = useCashiers(isAdmin);
  const locations = useLocationOptions();
  const customerName = customerHooks.useOne(filters.customer).data?.name ?? null;
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {/* Phones: one button opens every filter. */}
        <Button variant="outline" className="sm:hidden" onClick={() => setSheetOpen(true)}>
          <SlidersHorizontal data-icon="inline-start" />
          Filters
          {activeCount > 0 && (
            <Badge variant="secondary" className="ml-0.5 h-5 min-w-5 px-1.5 tabular-nums">
              {activeCount}
            </Badge>
          )}
        </Button>

        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          <PeriodToggle filters={filters} onChange={onChange} />
          <CustomDates filters={filters} onChange={onChange} />
          <FilterSelect
            label="Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            value={filters.status}
            onChange={(status) => onChange({ status })}
          />
          {isAdmin && (
            <FilterSelect
              label="Cashier"
              allLabel="All cashiers"
              options={cashiers}
              value={filters.cashier}
              onChange={(cashier) => onChange({ cashier })}
            />
          )}
          <CustomerFilter
            value={filters.customer}
            name={customerName}
            onChange={(customer) => onChange({ customer })}
          />
          {locations.length > 0 && (
            <FilterSelect
              label="Location"
              allLabel="All locations"
              options={locations}
              value={filters.location}
              onChange={(location) => onChange({ location })}
            />
          )}
          <FilterSelect
            label="Paid by"
            allLabel="Any payment"
            options={METHOD_OPTIONS}
            value={filters.method}
            onChange={(method) => onChange({ method })}
          />
        </div>

        {trailing}
      </div>

      <FilterChips
        filters={filters}
        onChange={onChange}
        onClear={onClear}
        cashiers={cashiers}
        locations={locations}
        customerName={customerName}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[90svh]">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow the list. Changes apply right away.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 overflow-y-auto px-4">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Period</span>
              <PeriodToggle filters={filters} onChange={onChange} className="flex-wrap" />
              <CustomDates filters={filters} onChange={onChange} />
            </div>
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(status) => onChange({ status })}
              wide
            />
            {isAdmin && (
              <FilterSelect
                label="Cashier"
                allLabel="All cashiers"
                options={cashiers}
                value={filters.cashier}
                onChange={(cashier) => onChange({ cashier })}
                wide
              />
            )}
            <CustomerFilter
              value={filters.customer}
              name={customerName}
              onChange={(customer) => onChange({ customer })}
              wide
            />
            {locations.length > 0 && (
              <FilterSelect
                label="Location"
                allLabel="All locations"
                options={locations}
                value={filters.location}
                onChange={(location) => onChange({ location })}
                wide
              />
            )}
            <FilterSelect
              label="Paid by"
              allLabel="Any payment"
              options={METHOD_OPTIONS}
              value={filters.method}
              onChange={(method) => onChange({ method })}
              wide
            />
          </div>
          <SheetFooter className="flex-row">
            <Button variant="outline" className="flex-1" onClick={onClear} disabled={activeCount === 0}>
              Clear all
            </Button>
            <Button className="flex-1" onClick={() => setSheetOpen(false)}>
              Done
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Today / 7 / 30 / 90 days / All time. The highlight slides to the pick. */
function PeriodToggle({ filters, onChange, className }: Omit<FilterProps, "isAdmin"> & { className?: string }) {
  const presets = PERIODS.filter((p) => p.value !== "custom");

  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      value={filters.period === "custom" ? [] : [filters.period]}
      onValueChange={(value) => value[0] && onChange({ period: value[0] as SalesFilters["period"] })}
      aria-label="Period"
      className={className}
    >
      {presets.map((p) => (
        <ToggleGroupItem
          key={p.value}
          value={p.value}
          className="relative isolate px-3 aria-pressed:bg-transparent data-[state=on]:bg-transparent"
        >
          {filters.period === p.value && (
            <motion.span
              layoutId="sales-period-pill"
              transition={SPRING}
              aria-hidden
              className="absolute inset-0 -z-10 rounded-[inherit] bg-muted"
            />
          )}
          {p.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Pick any first and last day. Future days can't be picked. */
function CustomDates({ filters, onChange }: Omit<FilterProps, "isAdmin">) {
  const [open, setOpen] = useState(false);
  const active = filters.period === "custom";
  const selected: DateRange | undefined =
    active && filters.from
      ? { from: fromDateKey(filters.from), to: filters.to ? fromDateKey(filters.to) : undefined }
      : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" className={cn(active && "border-ring bg-muted")} aria-pressed={active}>
            <CalendarDays data-icon="inline-start" />
            {active ? formatCustomRange(filters.from, filters.to) : "Custom dates"}
          </Button>
        }
      />
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          numberOfMonths={1}
          selected={selected}
          defaultMonth={selected?.from}
          disabled={{ after: new Date() }}
          onSelect={(range) => {
            onChange({
              period: "custom",
              from: range?.from ? toDateKey(range.from) : null,
              to: range?.to ? toDateKey(range.to) : null,
            });
            if (range?.from && range?.to && range.from.getTime() !== range.to.getTime()) setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function FilterSelect<T extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
  wide = false,
}: {
  label: string;
  allLabel: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T | null) => void;
  wide?: boolean;
}) {
  const items = [{ value: ALL, label: allLabel }, ...options];

  return (
    <Select
      items={items}
      value={value ?? ALL}
      onValueChange={(next) => next && onChange(next === ALL ? null : (next as T))}
    >
      <SelectTrigger className={cn(wide ? "w-full" : "w-40", value && "border-ring")} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Find a customer by name or phone and show only their sales. */
function CustomerFilter({
  value,
  name,
  onChange,
  wide = false,
}: {
  value: string | null;
  name: string | null;
  onChange: (customerId: string | null) => void;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const search = useDebouncedValue(text.trim(), 250);
  const { data, isFetching } = customerHooks.useList({ page: 1, pageSize: 8, search }, open && search.length > 0);
  const matches = search ? (data?.items ?? []) : [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" className={cn(wide ? "w-full justify-start" : "max-w-48", value && "border-ring")}>
            <UserRound data-icon="inline-start" />
            <span className="truncate">{value ? (name ?? "One customer") : "Any customer"}</span>
          </Button>
        }
      />
      <PopoverContent className="w-72 p-2" align="start">
        <div className="flex flex-col gap-2">
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              autoFocus
              aria-label="Find a customer"
              placeholder="Name or phone"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </InputGroup>
          {matches.length > 0 && (
            <ItemGroup className="max-h-64 overflow-y-auto">
              {matches.map((c) => (
                <Item
                  key={c.id}
                  size="xs"
                  render={
                    <button
                      type="button"
                      onClick={() => {
                        onChange(c.id);
                        setOpen(false);
                        setText("");
                      }}
                    />
                  }
                  className="hover:bg-muted focus-visible:bg-muted"
                >
                  <ItemContent>
                    <ItemTitle>{c.name}</ItemTitle>
                    {c.phone && <ItemDescription>{c.phone}</ItemDescription>}
                  </ItemContent>
                </Item>
              ))}
            </ItemGroup>
          )}
          {search && !isFetching && matches.length === 0 && (
            <p className="px-1 text-sm text-muted-foreground">No customer matches.</p>
          )}
          {value && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              Any customer
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** One removable chip per active filter. They pop in and out, and the rest close the gap. */
function FilterChips({
  filters,
  onChange,
  onClear,
  cashiers,
  locations,
  customerName,
}: Omit<FilterProps, "isAdmin"> & {
  onClear: () => void;
  cashiers: { value: string; label: string }[];
  locations: { value: string; label: string }[];
  customerName: string | null;
}) {
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.period !== DEFAULT_PERIOD) {
    const label =
      filters.period === "custom"
        ? formatCustomRange(filters.from, filters.to)
        : (PERIODS.find((p) => p.value === filters.period)?.label ?? "");
    chips.push({ key: "period", label, clear: () => onChange({ period: DEFAULT_PERIOD }) });
  }
  if (filters.status) {
    chips.push({ key: "status", label: STATUS_LABELS[filters.status], clear: () => onChange({ status: null }) });
  }
  if (filters.cashier) {
    const name = cashiers.find((c) => c.value === filters.cashier)?.label ?? "One cashier";
    chips.push({ key: "cashier", label: name, clear: () => onChange({ cashier: null }) });
  }
  if (filters.customer) {
    chips.push({ key: "customer", label: customerName ?? "One customer", clear: () => onChange({ customer: null }) });
  }
  if (filters.location) {
    const label = locations.find((l) => l.value === filters.location)?.label ?? "One location";
    chips.push({ key: "location", label, clear: () => onChange({ location: null }) });
  }
  if (filters.method) {
    chips.push({
      key: "method",
      label: `Paid by ${PAYMENT_LABELS[filters.method]}`,
      clear: () => onChange({ method: null }),
    });
  }

  return (
    <AnimatePresence initial={false}>
      {chips.length > 0 && (
        <motion.div
          key="chips"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.base, ease: EASE }}
        >
          <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
            <AnimatePresence mode="popLayout" initial={false}>
              {chips.map((chip) => (
                <motion.li
                  key={chip.key}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: DURATION.fast, layout: SPRING }}
                >
                  <Badge variant="secondary" className="h-7 gap-1 pr-1 pl-2.5 text-sm font-normal">
                    {chip.label}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="size-5 rounded-full"
                      aria-label={`Remove filter: ${chip.label}`}
                      onClick={chip.clear}
                    >
                      <X />
                    </Button>
                  </Badge>
                </motion.li>
              ))}
              <motion.li key="clear" layout transition={{ layout: SPRING }}>
                <Button variant="link" size="sm" className="h-7 px-1 text-muted-foreground" onClick={onClear}>
                  Clear all
                </Button>
              </motion.li>
            </AnimatePresence>
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
