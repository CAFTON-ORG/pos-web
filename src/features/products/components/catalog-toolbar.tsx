"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCategories } from "../hooks/use-products";
import type { SortDir } from "../services/products.service";

export const ALL_CATEGORIES = "ALL";

export function CatalogSearch({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <InputGroup className="sm:max-w-xs">
      <InputGroupInput
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
    </InputGroup>
  );
}

export function CategoryFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { data: categories = [] } = useCategories();
  const items = [
    { value: ALL_CATEGORIES, label: "All categories" },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  return (
    <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger aria-label="Filter by category" className="min-w-40">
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

export type { SortDir };

/**
 * A column header that sorts the table. The arrow shows the current direction;
 * clicking the active column flips it, clicking another starts at `firstDir`.
 */
export function SortableHead<T extends string>({
  column,
  label,
  sort,
  dir,
  onSort,
  firstDir = "asc",
  className,
}: {
  column: T;
  label: string;
  sort: T;
  dir: SortDir;
  onSort: (column: T, dir: SortDir) => void;
  firstDir?: SortDir;
  className?: string;
}) {
  const active = sort === column;
  const Arrow = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;

  return (
    <TableHead
      className={cn("text-xs text-muted-foreground", className)}
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(column, active ? (dir === "asc" ? "desc" : "asc") : firstDir)}
        className={cn(
          "inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          active && "text-foreground",
          className?.includes("text-right") && "flex-row-reverse",
        )}
      >
        {label}
        <Arrow className={cn("size-3", !active && "opacity-40")} aria-hidden />
        <span className="sr-only">
          {active ? `, sorted ${dir === "asc" ? "ascending" : "descending"}` : ", sort"}
        </span>
      </button>
    </TableHead>
  );
}

export function TablePagination({
  page,
  total,
  pageSize,
  noun,
  busy,
  onPageChange,
}: {
  page: number;
  total: number;
  pageSize: number;
  noun: [singular: string, plural: string];
  busy?: boolean;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        {total} {total === 1 ? noun[0] : noun[1]}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1 || busy} onClick={() => onPageChange(page - 1)}>
            Previous
          </Button>
          <span className="tabular-nums">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages || busy}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
