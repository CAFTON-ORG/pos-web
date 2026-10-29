"use client";

import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { ApiError } from "@/lib/api/client";
import { useUpdateEmployee } from "../hooks/use-employee-mutations";
import {
  editEmployeeSchema,
  employeeToForm,
  samePermissions,
  type EditEmployeeFormValues,
} from "../schemas/employee.schema";
import { RoleSelectField } from "./role-select-field";
import { PERMISSION_OPTIONS, type Employee } from "../types";

/** Rendered with a fresh `key` per employee, so the form seeds from the one being edited. */
export function EditEmployeeDialog({
  employee,
  isSelf,
  onOpenChange,
}: {
  employee: Employee | null;
  isSelf: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateEmployee = useUpdateEmployee();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditEmployeeFormValues>({
    resolver: zodResolver(editEmployeeSchema),
    defaultValues: employee ? employeeToForm(employee) : undefined,
  });
  // Admins have every permission, so the checkboxes only matter for employees.
  const isEmployee = useWatch({ control, name: "role" }) === "EMPLOYEE";

  const onSubmit = handleSubmit((values) => {
    if (!employee) return;
    const roleChanged = values.role !== employee.role;
    const grantsChanged = values.role === "EMPLOYEE" && !samePermissions(values.permissions, employee.permissions);

    updateEmployee.mutate(
      {
        id: employee.id,
        input: {
          name: values.name,
          role: values.role,
          ...(values.role === "EMPLOYEE" && { permissions: values.permissions }),
        },
      },
      {
        onSuccess: () => {
          toast.success(
            roleChanged || grantsChanged ? "Saved. They'll need to sign in again for the change to apply." : "Saved.",
          );
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the changes."),
      },
    );
  });

  return (
    <Dialog open={!!employee} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit employee</DialogTitle>
          <DialogDescription>
            {employee?.email}. Changing someone&apos;s role or access signs them out everywhere so it takes effect
            right away.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FloatingLabelInput
            label="Name"
            icon={<User className="size-4" />}
            error={errors.name?.message}
            {...register("name")}
          />
          <RoleSelectField control={control} name="role" error={errors.role?.message} disabled={isSelf} />
          {isSelf && <p className="text-xs text-muted-foreground">You can&apos;t change your own role.</p>}

          {isEmployee ? (
            <Controller
              control={control}
              name="permissions"
              render={({ field }) => (
                <FieldSet>
                  <FieldLegend variant="label">Inventory access</FieldLegend>
                  <FieldDescription>Everyone can see products and prices.</FieldDescription>
                  {PERMISSION_OPTIONS.map((option) => {
                    const id = `permission-${option.value}`;
                    return (
                      <Field key={option.value} orientation="horizontal">
                        <Checkbox
                          id={id}
                          checked={field.value.includes(option.value)}
                          onCheckedChange={(checked) =>
                            field.onChange(
                              checked
                                ? [...field.value, option.value]
                                : field.value.filter((p) => p !== option.value),
                            )
                          }
                        />
                        <FieldContent>
                          <FieldLabel htmlFor={id} className="font-normal">
                            {option.label}
                          </FieldLabel>
                          <FieldDescription>{option.description}</FieldDescription>
                        </FieldContent>
                      </Field>
                    );
                  })}
                </FieldSet>
              )}
            />
          ) : (
            <p className="text-xs text-muted-foreground">Admins can do everything, including inventory and costs.</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateEmployee.isPending}>
              {updateEmployee.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
