"use client";

import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { ROUTES } from "@/constants/routes";

const LINK = "font-medium text-foreground underline underline-offset-4";

/**
 * The clickwrap: "I agree to the Terms of Service and Privacy Policy." It
 * starts unticked, the whole sentence toggles it, and the two links open in a
 * new tab so nothing typed in the form is lost. Sign-up and accepting an
 * invite can't go ahead until it's ticked, and pos-api records the agreement
 * (User.termsAcceptedAt, termsVersion).
 */
export function TermsCheckbox({
  checked,
  onCheckedChange,
  error,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Field orientation="horizontal" data-invalid={!!error || undefined}>
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(value) => onCheckedChange(!!value)}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <FieldLabel htmlFor={id} className="leading-snug font-normal text-muted-foreground">
          <span>
            I agree to the{" "}
            <a href={ROUTES.terms} target="_blank" rel="noopener noreferrer" className={LINK}>
              Terms of Service
            </a>{" "}
            and{" "}
            <a href={ROUTES.privacy} target="_blank" rel="noopener noreferrer" className={LINK}>
              Privacy Policy
            </a>
            .
          </span>
        </FieldLabel>
      </Field>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}
