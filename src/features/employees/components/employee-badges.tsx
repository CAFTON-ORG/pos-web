"use client";

import { AnimatePresence, motion } from "motion/react";
import { Crown, CircleCheck, CircleSlash, MailQuestion, ShieldCheck, UserMinus, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ROLE_LABELS, type MembershipRole, type Role, type UserStatus } from "@/features/auth/types";
import { DURATION } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { PERMISSION_OPTIONS, STATUS_LABELS, type Employee } from "../types";

/** Admin or Employee; the business's owner (exactly one) gets an Owner badge instead. */
export function RoleBadge({ role, membershipRole }: { role: Role; membershipRole?: MembershipRole }) {
  if (membershipRole === "OWNER") {
    return (
      <Badge className="gap-1">
        <Crown className="size-3" />
        Owner
      </Badge>
    );
  }
  return <Badge variant={role === "ADMIN" ? "default" : "secondary"}>{ROLE_LABELS[role]}</Badge>;
}

const STATUS_ICONS: Record<UserStatus, LucideIcon> = {
  ACTIVE: CircleCheck,
  INVITED: MailQuestion,
  DISABLED: CircleSlash,
  REMOVED: UserMinus,
};

/** Status with an icon, so it's never told by color alone. Cross-fades when it changes. */
export function StatusBadge({ status }: { status: UserStatus }) {
  const variant =
    status === "DISABLED" ? "destructive" : status === "INVITED" || status === "REMOVED" ? "outline" : "secondary";
  const Icon = STATUS_ICONS[status];
  return (
    <span className="inline-grid">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status}
          className="col-start-1 row-start-1"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: DURATION.base }}
        >
          <Badge variant={variant} className="gap-1">
            <Icon className="size-3" />
            {STATUS_LABELS[status]}
          </Badge>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * What someone can do beyond the Register, at a glance: "Full access" for an
 * admin, a chip per inventory grant for an employee (the description on
 * hover), or "Register only".
 */
export function AccessSummary({
  employee,
  className,
}: {
  employee: Pick<Employee, "role" | "permissions">;
  className?: string;
}) {
  if (employee.role === "ADMIN") {
    return (
      <span className={cn("flex items-center gap-1 text-sm", className)}>
        <ShieldCheck className="size-3.5 text-muted-foreground" />
        Full access
      </span>
    );
  }
  const granted = PERMISSION_OPTIONS.filter((option) => employee.permissions.includes(option.value));
  if (granted.length === 0) {
    return <span className={cn("text-sm text-muted-foreground", className)}>Register only</span>;
  }
  return (
    <span className={cn("flex flex-wrap items-center gap-1", className)}>
      {granted.map((option) => (
        <Tooltip key={option.value}>
          <TooltipTrigger render={<span className="pointer-events-auto" />}>
            <Badge variant="outline" className="font-normal">
              {option.short}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <span className="font-medium">{option.label}:</span> {option.description}
          </TooltipContent>
        </Tooltip>
      ))}
    </span>
  );
}
