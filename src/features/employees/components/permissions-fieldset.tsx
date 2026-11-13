"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Permission } from "@/features/auth/types";
import { DURATION, EASE } from "@/lib/motion";
import { samePermissions } from "../schemas/employee.schema";
import { PERMISSION_GROUPS, PERMISSION_OPTIONS, PERMISSION_PRESETS } from "../types";

const labelOf = (p: Permission) => PERMISSION_OPTIONS.find((o) => o.value === p)?.label ?? p;

/**
 * What an employee can do beyond the Register: one-click presets, then a
 * checkbox per grant, grouped by module. Grants that need another (Restock
 * needs View stock; supplier payments need purchasing and costs) turn it on
 * with them; turning that one off turns them off too, says so, and offers
 * Undo. Shared by Add employee and Edit employee.
 */
export function PermissionsFieldset({
  value,
  onChange,
  idPrefix,
}: {
  value: Permission[];
  onChange: (next: Permission[]) => void;
  idPrefix: string;
}) {
  // What turning a grant off also took away, so it can be put back.
  const [dropped, setDropped] = useState<{
    before: Permission[];
    removed: Permission[];
    because: Permission;
  } | null>(null);
  const preset = PERMISSION_PRESETS.find((p) => samePermissions(p.permissions, value))?.value ?? null;

  function toggle(permission: Permission, checked: boolean) {
    const option = PERMISSION_OPTIONS.find((o) => o.value === permission)!;
    if (checked) {
      setDropped(null);
      onChange([...new Set([...value, permission, ...(option.requires ?? [])])]);
      return;
    }
    const dependents = PERMISSION_OPTIONS.filter(
      (o) => o.requires?.includes(permission) && value.includes(o.value),
    ).map((o) => o.value);
    setDropped(dependents.length > 0 ? { before: value, removed: dependents, because: permission } : null);
    onChange(value.filter((p) => p !== permission && !dependents.includes(p)));
  }

  return (
    <FieldSet>
      <FieldLegend variant="label">Access</FieldLegend>
      <FieldDescription>Everyone can use the Register and see products and prices.</FieldDescription>

      <ToggleGroup
        variant="outline"
        size="sm"
        spacing={1}
        className="flex-wrap"
        value={preset ? [preset] : []}
        onValueChange={(next) => {
          const picked = PERMISSION_PRESETS.find((p) => p.value === next[0]);
          if (!picked) return;
          setDropped(null);
          onChange(picked.permissions);
        }}
        aria-label="Quick picks"
      >
        {PERMISSION_PRESETS.map((p) => (
          <ToggleGroupItem key={p.value} value={p.value}>
            {p.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {PERMISSION_GROUPS.map((group) => (
        <div key={group} role="group" aria-label={group} className="flex flex-col gap-3">
          <p className="text-xs font-medium text-muted-foreground">{group}</p>
          {PERMISSION_OPTIONS.filter((option) => option.group === group).map((option) => {
            const id = `${idPrefix}-permission-${option.value}`;
            return (
              <Field key={option.value} orientation="horizontal">
                <Checkbox
                  id={id}
                  checked={value.includes(option.value)}
                  onCheckedChange={(checked) => toggle(option.value, !!checked)}
                />
                <FieldContent>
                  <FieldLabel htmlFor={id} className="font-normal">
                    {option.label}
                  </FieldLabel>
                  <FieldDescription>
                    {option.description}
                    {option.requires && <> Turns on {option.requires.map(labelOf).join(", ")} too.</>}
                  </FieldDescription>
                </FieldContent>
              </Field>
            );
          })}
        </div>
      ))}

      <AnimatePresence initial={false}>
        {dropped && (
          <motion.p
            key="dropped"
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: DURATION.fast, ease: EASE }}
            className="flex flex-wrap items-center gap-x-1 text-xs text-muted-foreground"
          >
            {dropped.removed.map(labelOf).join(" and ")} turned off too: they need {labelOf(dropped.because)}.
            <Button
              type="button"
              variant="link"
              size="xs"
              className="h-auto p-0 text-xs"
              onClick={() => {
                onChange(dropped.before);
                setDropped(null);
              }}
            >
              Undo
            </Button>
          </motion.p>
        )}
      </AnimatePresence>
    </FieldSet>
  );
}
