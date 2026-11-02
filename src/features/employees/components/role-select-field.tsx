"use client";

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { Lock } from "lucide-react";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Role } from "@/features/auth/types";
import { ROLE_OPTIONS } from "../types";

/**
 * The role as two choice cards, each saying what that role can do. Shared by
 * Add employee and Edit employee. `lockedReason` disables it with a lock and
 * says why (e.g. your own role).
 */
export function RoleSelectField<T extends FieldValues>({
  control,
  name,
  error,
  lockedReason,
  idPrefix,
}: {
  control: Control<T>;
  name: Path<T>;
  error?: string;
  lockedReason?: string;
  /** Keeps the radio ids unique when two forms are on the page. */
  idPrefix: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <FieldSet>
          <FieldLegend variant="label" className="flex items-center gap-1.5">
            Role
            {lockedReason && (
              <Tooltip>
                <TooltipTrigger
                  render={<span tabIndex={0} aria-label={lockedReason} className="flex rounded-full text-muted-foreground" />}
                >
                  <Lock className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent>{lockedReason}</TooltipContent>
              </Tooltip>
            )}
          </FieldLegend>
          <RadioGroup
            value={field.value ?? null}
            onValueChange={(value) => value && field.onChange(value as Role)}
            disabled={!!lockedReason}
            aria-invalid={!!error}
            className="grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {ROLE_OPTIONS.map((option) => {
              const id = `${idPrefix}-role-${option.value}`;
              return (
                <FieldLabel key={option.value} htmlFor={id}>
                  <Field orientation="horizontal" data-disabled={lockedReason ? true : undefined} className="items-start">
                    <FieldContent>
                      <FieldTitle>{option.label}</FieldTitle>
                      <FieldDescription className="text-xs">{option.description}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value={option.value} id={id} ref={field.ref} />
                  </Field>
                </FieldLabel>
              );
            })}
          </RadioGroup>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </FieldSet>
      )}
    />
  );
}
