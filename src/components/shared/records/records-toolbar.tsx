"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DURATION, EASE } from "@/lib/motion";
import type { RecordSort, RecordStatus } from "./use-record-filters";

/** Typing in another field (or a dialog) shouldn't be hijacked by "/". */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

/**
 * Search ("/" focuses it, Esc clears it), Active / Archived, sort, and Clear
 * filters whenever a filter is on. Shared by the Management pages.
 */
export function RecordsToolbar({
  searchText,
  onSearchText,
  searchPlaceholder,
  searchLabel,
  status,
  onStatus,
  showStatus = true,
  sorts,
  sort,
  onSort,
  activeCount,
  onClear,
}: {
  searchText: string;
  onSearchText: (text: string) => void;
  searchPlaceholder: string;
  searchLabel: string;
  status: RecordStatus;
  onStatus: (status: RecordStatus) => void;
  /** Off for people who can only ever see active records. */
  showStatus?: boolean;
  sorts: RecordSort[];
  sort: string;
  onSort: (sort: string) => void;
  activeCount: number;
  onClear: () => void;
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

  const sortItems = sorts.map((s) => ({ value: s.value, label: s.label }));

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
          placeholder={searchPlaceholder}
          aria-label={searchLabel}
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
        {showStatus && (
          <ToggleGroup
            variant="outline"
            value={[status]}
            onValueChange={(next) => next[0] && onStatus(next[0] as RecordStatus)}
            aria-label="Show"
          >
            <ToggleGroupItem value="ACTIVE">Active</ToggleGroupItem>
            <ToggleGroupItem value="ARCHIVED">Archived</ToggleGroupItem>
          </ToggleGroup>
        )}

        {sorts.length > 1 && (
          <Select items={sortItems} value={sort} onValueChange={(next) => next && onSort(next)}>
            <SelectTrigger aria-label="Sort" className="w-44">
              <ArrowUpDown className="text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {sortItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}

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
