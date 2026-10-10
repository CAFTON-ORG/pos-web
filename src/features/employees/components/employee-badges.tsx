import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, type Role, type UserStatus } from "@/features/auth/types";
import { STATUS_LABELS } from "../types";

export function RoleBadge({ role }: { role: Role }) {
  return <Badge variant={role === "ADMIN" ? "default" : "secondary"}>{ROLE_LABELS[role]}</Badge>;
}

export function StatusBadge({ status }: { status: UserStatus }) {
  const variant = status === "DISABLED" ? "destructive" : status === "INVITED" ? "outline" : "secondary";
  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}
