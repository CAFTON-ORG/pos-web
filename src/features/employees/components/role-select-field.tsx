"use client";

import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { ShieldUser } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ROLE_OPTIONS = [
  { value: "EMPLOYEE", label: "Employee" },
  { value: "ADMIN", label: "Admin" },
] as const;

/** Role picker styled to sit next to the FloatingLabelInputs (always-floated label). */
export function RoleSelectField<T extends FieldValues>({
  control,
  name,
  error,
  disabled,
}: {
  control: Control<T>;
  name: Path<T>;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex flex-col gap-1.5">
          <div className="relative">
            <Select
              items={ROLE_OPTIONS}
              value={field.value ?? null}
              onValueChange={(value) => value && field.onChange(value)}
              disabled={disabled}
            >
              <SelectTrigger
                ref={field.ref}
                onBlur={field.onBlur}
                aria-invalid={!!error}
                aria-label="Role"
                className="w-full gap-2.5 pl-3 data-[size=default]:h-11"
              >
                <ShieldUser className="text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <span className="pointer-events-none absolute left-3 top-0 -translate-y-1/2 rounded bg-card px-1 text-xs text-muted-foreground">
              Role
            </span>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      )}
    />
  );
}
