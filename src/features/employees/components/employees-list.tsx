"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { fadeUp, stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { activity, displayName } from "../lib/format";
import { STATUS_LABELS, type Employee } from "../types";
import { AccessSummary, RoleBadge, StatusBadge } from "./employee-badges";
import { EmployeeRowMenu, type EmployeeActions } from "./employee-actions";

const COLUMNS = "lg:grid-cols-[minmax(0,1.6fr)_5.5rem_minmax(0,1.3fr)_6.5rem_8.5rem_2rem]";

/**
 * The team. Each row is a link to that person's detail sheet (`?employee=`),
 * so it opens with a click, Enter, or in a new tab; ↑/↓ move between rows; the
 * `⋯` menu has the quick actions. From `lg` up it's a table-like grid; below,
 * cards, so nothing scrolls sideways.
 *
 * Motion: rows fade up one after another on the first load only. `highlightId`
 * (someone just added) gets a highlight that fades out.
 */
export function EmployeesList({
  employees,
  actions,
  openId,
  hrefFor,
  highlightId,
  now,
}: {
  employees: Employee[];
  actions: EmployeeActions;
  openId: string | null;
  hrefFor: (id: string) => string;
  highlightId: string | null;
  /** When "2 h ago" is measured from. */
  now: number;
}) {
  // After the first reveal, rows from a new page or filter just appear.
  const [entered, setEntered] = useState(false);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-employee-link]")];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = links[index + (event.key === "ArrowDown" ? 1 : -1)] ?? (index === -1 ? links[0] : null);
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  return (
    <div className="flex flex-col gap-2" onKeyDown={onKeyDown}>
      {/* Column names, from lg up. */}
      <div aria-hidden className={cn("hidden gap-3 px-4 text-xs font-medium text-muted-foreground lg:grid", COLUMNS)}>
        <span>Employee</span>
        <span>Role</span>
        <span>Access</span>
        <span>Status</span>
        <span>Last active</span>
        <span />
      </div>

      <motion.div
        variants={stagger(0.04)}
        initial={entered ? false : "hidden"}
        animate="show"
        onAnimationComplete={() => setEntered(true)}
        className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card"
      >
        {employees.map((employee) => {
          const isSelf = employee.id === actions.meId;
          const disabled = employee.status === "DISABLED";
          const open = employee.id === openId;
          const seen = activity(employee, now);
          const name = displayName(employee);
          return (
            <motion.div
              key={employee.id}
              variants={fadeUp}
              initial={entered ? false : undefined}
              className={cn(
                "group relative transition-colors has-[a:focus-visible]:bg-muted/60 hover:bg-muted/40",
                open && "bg-muted",
              )}
            >
              {employee.id === highlightId && (
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-primary/10"
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 1.5, delay: 0.6 }}
                />
              )}
              <Link
                href={hrefFor(employee.id)}
                scroll={false}
                data-employee-link
                aria-current={open ? "true" : undefined}
                title={seen.title}
                className="absolute inset-0 z-0 rounded-[inherit] outline-none"
              >
                <span className="sr-only">
                  {name}
                  {isSelf && " (you)"}, {employee.role === "ADMIN" ? "admin" : "employee"},{" "}
                  {STATUS_LABELS[employee.status]}, {seen.label}
                </span>
              </Link>

              {/* Below lg: a card. */}
              <div className="pointer-events-none flex flex-col gap-2 px-4 py-3 lg:hidden">
                <div className="flex items-center gap-3">
                  <Person employee={employee} isSelf={isSelf} muted={disabled} />
                  <div className="pointer-events-auto relative z-10 ml-auto">
                    <EmployeeRowMenu employee={employee} actions={actions} />
                  </div>
                </div>
                <div aria-hidden className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pl-11">
                  <RoleBadge role={employee.role} membershipRole={employee.membershipRole} />
                  <StatusBadge status={employee.status} />
                  <span className="text-xs text-muted-foreground">{seen.label}</span>
                </div>
                <div aria-hidden className={cn("pl-11", disabled && "opacity-60")}>
                  <AccessSummary employee={employee} />
                </div>
              </div>

              {/* lg and up: a row. */}
              <div
                className={cn("pointer-events-none hidden items-center gap-3 px-4 py-2.5 text-sm lg:grid", COLUMNS)}
              >
                <Person employee={employee} isSelf={isSelf} muted={disabled} />
                <span aria-hidden>
                  <RoleBadge role={employee.role} membershipRole={employee.membershipRole} />
                </span>
                <span aria-hidden className={cn(disabled && "opacity-60")}>
                  <AccessSummary employee={employee} />
                </span>
                <span aria-hidden>
                  <StatusBadge status={employee.status} />
                </span>
                <span aria-hidden className="truncate text-muted-foreground tabular-nums">
                  {seen.label}
                </span>
                <span className="pointer-events-auto relative z-10">
                  <EmployeeRowMenu employee={employee} actions={actions} />
                </span>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}

function Person({ employee, isSelf, muted }: { employee: Employee; isSelf: boolean; muted: boolean }) {
  return (
    <div aria-hidden className="flex min-w-0 items-center gap-3">
      <PersonAvatar
        name={employee.name}
        email={employee.email}
        seed={employee.id}
        className={cn(muted && "opacity-50 grayscale")}
      />
      <div className={cn("flex min-w-0 flex-col", muted && "text-muted-foreground")}>
        <span className="truncate font-medium">
          {displayName(employee)}
          {isSelf && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}
        </span>
        <span className="truncate text-xs text-muted-foreground">{employee.email}</span>
      </div>
    </div>
  );
}
