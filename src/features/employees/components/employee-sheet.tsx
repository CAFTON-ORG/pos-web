"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Clock,
  LogOut,
  MailPlus,
  Pencil,
  ReceiptText,
  ShieldCheck,
  UserPlus,
  UserMinus, UserX,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ROUTES } from "@/constants/routes";
import { ApiError } from "@/lib/api/client";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useEmployee } from "../hooks/use-employees";
import { displayName, fullDate, timeAgo } from "../lib/format";
import { PERMISSION_OPTIONS, type Employee } from "../types";
import { RoleBadge, StatusBadge } from "./employee-badges";
import { SELF_DISABLE_REASON, type EmployeeActions } from "./employee-actions";

/** Arrow keys shouldn't steal from a field, or from a dialog opened over the sheet. */
function shouldIgnore(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return true;
  return document.querySelectorAll("[role=dialog],[role=alertdialog]").length > 1;
}

/**
 * One person: who they are, what they can do, when they were last around, a
 * link to their sales, and every action from the row menu. Kept in the URL
 * (`?employee=`), so Back closes it and the link can be shared. Previous/Next
 * (and ↑/↓ or ←/→) step through the list on screen without closing.
 */
export function EmployeeSheet({
  id,
  siblings,
  onNavigate,
  actions,
  now,
}: {
  id: string | null;
  /** The ids in the list on screen, in order. */
  siblings: string[];
  onNavigate: (id: string | null) => void;
  actions: EmployeeActions;
  now: number;
}) {
  const { data: employee, error } = useEmployee(id);
  // Which way the content slides: +1 to the next person, -1 back.
  const [direction, setDirection] = useState(0);

  // A link to someone who no longer exists: close, and say so.
  const missing = !!id && error instanceof ApiError && error.status === 404;
  useEffect(() => {
    if (!missing) return;
    toast.error("That employee doesn't exist.");
    onNavigate(null);
  }, [missing, onNavigate]);

  const index = id ? siblings.indexOf(id) : -1;
  const prevId = index > 0 ? siblings[index - 1] : null;
  const nextId = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  const step = (target: string | null, dir: number) => {
    if (!target) return;
    setDirection(dir);
    onNavigate(target);
  };

  useEffect(() => {
    if (!id) return;
    function onKey(event: KeyboardEvent) {
      if (shouldIgnore(event.target)) return;
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") step(prevId, -1);
      if (event.key === "ArrowDown" || event.key === "ArrowRight") step(nextId, 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const isSelf = !!employee && employee.id === actions.meId;

  return (
    <Dialog open={!!id && !missing} onOpenChange={(open) => !open && onNavigate(null)}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-8">
            <DialogTitle>{employee ? displayName(employee) : "Employee"}</DialogTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Previous employee"
                title="Previous (↑)"
                disabled={!prevId}
                onClick={() => step(prevId, -1)}
              >
                <ChevronUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Next employee"
                title="Next (↓)"
                disabled={!nextId}
                onClick={() => step(nextId, 1)}
              >
                <ChevronDown />
              </Button>
            </div>
          </div>
          <DialogDescription className="flex items-center gap-2">
            <span className="truncate">{employee?.email ?? " "}</span>
            <span className="hidden shrink-0 sm:inline">
              <Kbd>↑</Kbd> <Kbd>↓</Kbd>
            </span>
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="gap-0 overflow-x-clip px-0">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={id ?? "none"}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ opacity: 0, y: dir * 24 }),
                center: { opacity: 1, y: 0 },
                exit: (dir: number) => ({ opacity: 0, y: dir * -24 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: DURATION.base, ease: EASE }}
              className="flex flex-col"
            >
              {!employee ? <SheetSkeleton /> : <Details employee={employee} isSelf={isSelf} now={now} />}
            </motion.div>
          </AnimatePresence>
        </DialogBody>

        {employee && (
          <DialogFooter>
            <SheetActions employee={employee} isSelf={isSelf} actions={actions} />
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Details({ employee, isSelf, now }: { employee: Employee; isSelf: boolean; now: number }) {
  return (
    <>
      <div className="flex items-center gap-3 px-4 py-4">
        <PersonAvatar name={employee.name} email={employee.email} seed={employee.id} size="lg" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="truncate text-lg font-semibold">
            {displayName(employee)}
            {isSelf && <span className="ml-1.5 text-sm font-normal text-muted-foreground">(you)</span>}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <RoleBadge role={employee.role} membershipRole={employee.membershipRole} />
            <StatusBadge status={employee.status} />
          </div>
        </div>
      </div>

      <Separator />

      <Section title="What they can do">
        {employee.role === "ADMIN" ? (
          <p className="flex items-start gap-2 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            Full access at every location, including employees, inventory, purchasing, costs and store settings.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            <AccessLine granted label="Register" description="Ring up sales and see their own sales." />
            {employee.locations.length > 0 && (
              <AccessLine granted label="Works at" description={employee.locations.map((l) => l.name).join(", ")} />
            )}
            {PERMISSION_OPTIONS.map((option) => (
              <AccessLine
                key={option.value}
                granted={employee.permissions.includes(option.value)}
                label={option.label}
                description={option.description}
              />
            ))}
          </ul>
        )}
      </Section>

      <Separator />

      <Section title="Activity">
        <dl className="flex flex-col gap-2 text-sm">
          <Fact icon={<Clock />} label="Last signed in">
            {employee.lastLoginAt ? (
              <span title={fullDate(employee.lastLoginAt)}>{timeAgo(employee.lastLoginAt, now)}</span>
            ) : (
              "Never"
            )}
          </Fact>
          <Fact icon={<UserPlus />} label={employee.status === "INVITED" ? "Invited" : "Added"}>
            <span title={fullDate(employee.createdAt)}>{fullDate(employee.createdAt)}</span>
          </Fact>
        </dl>
        {employee.status === "INVITED" && (
          <p className="mt-2 text-xs text-muted-foreground">
            They haven&apos;t set up their account yet. Resend the invite if they can&apos;t find the email.
          </p>
        )}
      </Section>

      <Separator />

      <Section title="Sales">
        <Button
          variant="outline"
          className="w-full justify-start"
          render={<Link href={`${ROUTES.sales}?cashier=${employee.id}&range=all`} />}
          nativeButton={false}
        >
          <ReceiptText data-icon="inline-start" />
          View their sales
        </Button>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 px-4 py-4">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

function AccessLine({ granted, label, description }: { granted: boolean; label: string; description: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <span
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full",
          granted ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {granted ? <Check className="size-3" /> : <X className="size-3" />}
      </span>
      <span className={cn("flex flex-col", !granted && "text-muted-foreground")}>
        <span className="text-sm font-medium">
          {label}
          <span className="sr-only">{granted ? ": allowed" : ": not allowed"}</span>
        </span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </span>
    </li>
  );
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-muted-foreground">
      {icon}
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="ml-auto text-right">{children}</dd>
    </div>
  );
}

function SheetActions({
  employee,
  isSelf,
  actions,
}: {
  employee: Employee;
  isSelf: boolean;
  actions: EmployeeActions;
}) {
  const resendState = actions.resendState(employee);
  const locked = actions.lockedReason(employee);
  // A former member: their page reads, but there's nothing to do here (invite them again from Invite).
  if (employee.status === "REMOVED") {
    return <p className="text-sm text-muted-foreground">No longer part of this business. Invite them again to bring them back.</p>;
  }
  // The owner, or an admin when you aren't the owner: say why instead of showing buttons that fail.
  if (locked) return <p className="text-sm text-muted-foreground">{locked}</p>;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        {employee.status === "INVITED" && (
          <Button
            variant="outline"
            className="flex-1"
            disabled={resendState !== "idle"}
            onClick={() => actions.resend(employee)}
          >
            {resendState === "sending" ? (
              <Spinner data-icon="inline-start" />
            ) : resendState === "sent" ? (
              <Check data-icon="inline-start" />
            ) : (
              <MailPlus data-icon="inline-start" />
            )}
            {resendState === "sending" ? "Sending…" : resendState === "sent" ? "Invite sent" : "Resend invite"}
          </Button>
        )}
        {employee.status === "ACTIVE" && (
          <Button variant="outline" className="flex-1" onClick={() => actions.access(employee, "sign-out")}>
            <LogOut data-icon="inline-start" />
            Sign out of this business
          </Button>
        )}
        {employee.status === "DISABLED" ? (
          <Button variant="outline" className="flex-1" onClick={() => actions.access(employee, "enable")}>
            <CircleCheck data-icon="inline-start" />
            Enable
          </Button>
        ) : isSelf ? (
          <Tooltip>
            <TooltipTrigger render={<div tabIndex={0} className="flex-1 rounded-2xl" aria-label={SELF_DISABLE_REASON} />}>
              <Button variant="outline" className="w-full text-destructive" disabled>
                <UserX data-icon="inline-start" />
                Disable
              </Button>
            </TooltipTrigger>
            <TooltipContent>{SELF_DISABLE_REASON}</TooltipContent>
          </Tooltip>
        ) : (
          <Button
            variant="outline"
            className="flex-1 text-destructive"
            onClick={() => actions.access(employee, "disable")}
          >
            <UserX data-icon="inline-start" />
            Disable
          </Button>
        )}
      </div>
      <div className="flex gap-2">
        {!isSelf && (
          <Button variant="outline" className="flex-1 text-destructive" onClick={() => actions.access(employee, "remove")}>
            <UserMinus data-icon="inline-start" />
            Remove
          </Button>
        )}
        <Button className="flex-1" onClick={() => actions.edit(employee)}>
          <Pencil data-icon="inline-start" />
          Edit
        </Button>
      </div>
    </div>
  );
}

function SheetSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 px-4 py-4">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>
      {[4, 2, 1].map((lines, s) => (
        <div key={s} className="flex flex-col gap-3 border-t px-4 py-4">
          <Skeleton className="h-3 w-24" />
          {Array.from({ length: lines }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
