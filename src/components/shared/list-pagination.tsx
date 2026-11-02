"use client";

import type { MouseEvent } from "react";
import { ChevronFirst, ChevronLast } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";


/** Page numbers to show: first, last, and the two either side of the current one, with gaps. */
function pageWindow(page: number, pages: number): (number | "gap")[] {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/**
 * "Showing 21–40 of 312", page numbers with First/Last, and how many per page.
 * The links are real links (`hrefFor`), so they open in a new tab too; a plain
 * click is handled here so the list scrolls back to its own top.
 */
export function ListPagination({
  page,
  pageSize,
  total,
  hrefFor,
  onPage,
  onPageSize,
  pageSizes,
  sizeLabel,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  /** The "N per page" choices. */
  pageSizes: readonly number[];
  /** The page-size picker's accessible name, e.g. "Sales per page". */
  sizeLabel: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);

  const go = (target: number) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (target !== page && target >= 1 && target <= pages) onPage(target);
  };
  const edge = (disabled: boolean) => cn(disabled && "pointer-events-none opacity-50");
  const sizeItems = pageSizes.map((s) => ({ value: String(s), label: `${s} per page` }));

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
      <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
        Showing {first.toLocaleString("en-PH")}–{last.toLocaleString("en-PH")} of {total.toLocaleString("en-PH")}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {pages > 1 && (
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem className="hidden sm:list-item">
                <PaginationLink
                  href={hrefFor(1)}
                  onClick={go(1)}
                  aria-label="First page"
                  aria-disabled={page <= 1}
                  className={edge(page <= 1)}
                >
                  <ChevronFirst />
                </PaginationLink>
              </PaginationItem>
              <PaginationItem>
                <PaginationPrevious
                  href={hrefFor(page - 1)}
                  onClick={go(page - 1)}
                  aria-disabled={page <= 1}
                  className={edge(page <= 1)}
                />
              </PaginationItem>
              {pageWindow(page, pages).map((p, i) =>
                p === "gap" ? (
                  <PaginationItem key={`gap-${i}`} className="hidden sm:list-item">
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={p} className={cn(p !== page && "hidden sm:list-item")}>
                    <PaginationLink href={hrefFor(p)} onClick={go(p)} isActive={p === page} aria-label={`Page ${p}`}>
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}
              <PaginationItem>
                <PaginationNext
                  href={hrefFor(page + 1)}
                  onClick={go(page + 1)}
                  aria-disabled={page >= pages}
                  className={edge(page >= pages)}
                />
              </PaginationItem>
              <PaginationItem className="hidden sm:list-item">
                <PaginationLink
                  href={hrefFor(pages)}
                  onClick={go(pages)}
                  aria-label="Last page"
                  aria-disabled={page >= pages}
                  className={edge(page >= pages)}
                >
                  <ChevronLast />
                </PaginationLink>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}

        <Select items={sizeItems} value={String(pageSize)} onValueChange={(v) => v && onPageSize(Number(v))}>
          <SelectTrigger className="w-36" aria-label={sizeLabel}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {sizeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
