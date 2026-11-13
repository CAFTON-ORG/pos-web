"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { fadeUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type RecordColumn<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Right-align numbers. */
  numeric?: boolean;
};

/**
 * A master-record list (suppliers, customers, locations). Each row is a link
 * to that record's sheet, so it opens with a click, Enter, or in a new tab;
 * ↑/↓ move between rows. From `lg` up it's a grid with column headers
 * (`grid` sets the widths); below, cards (`card`), so nothing scrolls sideways.
 * Rows fade up one after another on the first load only.
 */
export function RecordsList<T extends { id: string }>({
  rows,
  columns,
  grid,
  card,
  label,
  hrefFor,
  openId,
  muted,
}: {
  rows: T[];
  columns: RecordColumn<T>[];
  /** Tailwind grid columns for lg up, e.g. "lg:grid-cols-[minmax(0,2fr)_1fr_6rem]". */
  grid: string;
  /** The row as a card, below lg. */
  card: (row: T) => ReactNode;
  /** What a screen reader hears for the row's link. */
  label: (row: T) => string;
  hrefFor: (id: string) => string;
  openId: string | null;
  /** Dim a row (archived). */
  muted?: (row: T) => boolean;
}) {
  const [entered, setEntered] = useState(false);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-record-link]")];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = links[index + (event.key === "ArrowDown" ? 1 : -1)] ?? (index === -1 ? links[0] : null);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  return (
    <div className="flex flex-col gap-2" onKeyDown={onKeyDown}>
      <div aria-hidden className={cn("hidden gap-3 px-4 text-xs font-medium text-muted-foreground lg:grid", grid)}>
        {columns.map((c) => (
          <span key={c.key} className={cn(c.numeric && "text-right")}>
            {c.header}
          </span>
        ))}
      </div>

      <motion.div
        variants={stagger(0.04)}
        initial={entered ? false : "hidden"}
        animate="show"
        onAnimationComplete={() => setEntered(true)}
        className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card"
      >
        {rows.map((row) => {
          const open = row.id === openId;
          return (
            <motion.div
              key={row.id}
              variants={fadeUp}
              initial={entered ? false : undefined}
              className={cn(
                "relative transition-colors has-[a:focus-visible]:bg-muted/60 hover:bg-muted/40",
                open && "bg-muted",
                muted?.(row) && "text-muted-foreground",
              )}
            >
              <Link
                href={hrefFor(row.id)}
                scroll={false}
                data-record-link
                aria-current={open ? "true" : undefined}
                className="absolute inset-0 z-0 rounded-[inherit] outline-none"
              >
                <span className="sr-only">{label(row)}</span>
              </Link>

              <div aria-hidden className="pointer-events-none px-4 py-3 lg:hidden">
                {card(row)}
              </div>

              <div
                aria-hidden
                className={cn("pointer-events-none hidden items-center gap-3 px-4 py-2.5 text-sm lg:grid", grid)}
              >
                {columns.map((c) => (
                  <div key={c.key} className={cn("min-w-0", c.numeric && "text-right tabular-nums")}>
                    {c.cell(row)}
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
