import { Circle, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** Live checklist under a new-password + confirm pair. Mirrors the rules in
 * `newPassword` (auth.schema.ts), so keep the two in step. */
export function PasswordChecklist({ password, confirmPassword }: { password: string; confirmPassword: string }) {
  const rules = [
    { label: "At least 8 characters", met: password.length >= 8 && password.length <= 128 },
    { label: "Both passwords match", met: password.length > 0 && password === confirmPassword },
  ];

  return (
    <ul aria-label="Password requirements" className="flex flex-col gap-1.5 text-sm">
      {rules.map(({ label, met }) => (
        <li
          key={label}
          className={cn("flex items-center gap-2 transition-colors", met ? "text-success" : "text-muted-foreground")}
        >
          {met ? <CircleCheck className="size-4 shrink-0" /> : <Circle className="size-4 shrink-0" />}
          <span>{label}</span>
          <span className="sr-only">{met ? "(done)" : "(not yet)"}</span>
        </li>
      ))}
    </ul>
  );
}
