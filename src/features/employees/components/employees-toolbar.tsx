"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { UserStatus } from "@/features/auth/types";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ROLE_FILTERS, SORTS, STATUS_FILTERS, type EmployeeFilters } from "../lib/filters";
import type { EmployeeStatusCounts } from "../types";

const ALL = "ALL";

/** Typing in another field (or a dialog) shouldn't be hijacked by "/". */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

/**
 * Search (name or email; "/" focuses it, Esc clears it), role, status with
 * how many are in each ("Invited · 2"), sort, and Clear filters whenever any
 * filter is on.
 */
export function EmployeesToolbar({
  searchText,
  onSearchText,
  filters,
  onChange,
  onClear,
  activeCount,
  counts,
}: {
  searchText: string;
  onSearchText: (text: string) => void;
  filters: EmployeeFilters;
  onChange: (patch: Partial<EmployeeFilters>) => void;
  onClear: () => void;
  activeCount: number;
  counts: EmployeeStatusCounts | undefined;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector("[role=dialog]")) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const total = counts ? counts.ACTIVE + counts.INVITED + counts.DISABLED : null;
  const withCount = (label: string, n: number | null | undefined) => (n == null ? label : `${label} · ${n}`);
  const roleItems = [{ value: ALL, label: "All roles" }, ...ROLE_FILTERS];
  const statusItems = [
    { value: ALL, label: withCount("All statuses", total) },
    ...STATUS_FILTERS.map((s) => ({ value: s.value, label: withCount(s.label, counts?.[s.value as UserStatus]) })),
  ];

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <InputGroup className="sm:max-w-xs sm:flex-1">
        <InputGroupInput
          ref={inputRef}
          value={searchText}
          onChange={(event) => onSearchText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && searchText) {
              event.preventDefault();
              onSearchText("");
            }
          }}
          placeholder="Search name or email"
          aria-label="Search employees"
        />
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupAddon align="inline-end">
          {searchText ? (
            <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => onSearchText("")}>
              <X />
            </InputGroupButton>
          ) : (
            <Kbd className="hidden sm:inline-flex">/</Kbd>
          )}
        </InputGroupAddon>
      </InputGroup>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Filter by role"
          items={roleItems}
          value={filters.role ?? ALL}
          active={!!filters.role}
          onChange={(v) => onChange({ role: v === ALL ? null : (v as EmployeeFilters["role"]) })}
        />
        <FilterSelect
          label="Filter by status"
          items={statusItems}
          value={filters.status ?? ALL}
          active={!!filters.status}
          onChange={(v) => onChange({ status: v === ALL ? null : (v as UserStatus) })}
          className="w-44"
        />
        <FilterSelect
          label="Sort"
          items={SORTS.map((s) => ({ value: s.value, label: s.label }))}
          value={filters.sort}
          onChange={(v) => onChange({ sort: v })}
          icon={<ArrowUpDown className="text-muted-foreground" />}
          className="w-48"
        />

        <AnimatePresence initial={false}>
          {activeCount > 0 && (
            <motion.div
              key="clear"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: DURATION.fast, ease: EASE }}
            >
              <Button variant="ghost" onClick={onClear} className="text-muted-foreground">
                <X data-icon="inline-start" />
                Clear filters
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  items,
  value,
  onChange,
  active = false,
  icon,
  className,
}: {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  active?: boolean;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger aria-label={label} className={cn("w-36", active && "border-ring", className)}>
        {icon}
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
