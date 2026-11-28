"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { LogOut, ShieldCheck, User } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { ApiError } from "@/lib/api/client";
import { DURATION, EASE } from "@/lib/motion";
import { useUpdateEmployee } from "../hooks/use-employee-mutations";
import {
  editEmployeeSchema,
  employeeToForm,
  samePermissions,
  type EditEmployeeFormValues,
} from "../schemas/employee.schema";
import { displayName } from "../lib/format";
import { LocationAccessFieldset } from "./location-access-fieldset";
import { PermissionsFieldset } from "./permissions-fieldset";
import { RoleSelectField } from "./role-select-field";
import type { Employee } from "../types";

const reveal = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: DURATION.base, ease: EASE },
};

/**
 * Change someone's name, role and inventory access. Save is off until
 * something changes; the "they'll be signed out" warning only shows when the
 * role or access actually changes (a name change doesn't sign anyone out);
 * closing with unsaved changes asks first.
 *
 * Rendered with a fresh `key` per employee, so the form seeds from the one being edited.
 */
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
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<EditEmployeeFormValues>({
    resolver: zodResolver(editEmployeeSchema),
    defaultValues: employee ? employeeToForm(employee) : undefined,
  });
  const [role, permissions] = useWatch({ control, name: ["role", "permissions"] });
  // Admins have every permission, so the checkboxes only matter for employees.
  const isEmployee = role === "EMPLOYEE";
  const signsOut =
    !!employee &&
    (role !== employee.role || (isEmployee && !samePermissions(permissions ?? [], employee.permissions)));
  const name = employee ? displayName(employee) : "";

  function requestClose() {
    if (isDirty && !updateEmployee.isPending) setConfirmingDiscard(true);
    else onOpenChange(false);
  }

  const onSubmit = handleSubmit((values) => {
    if (!employee) return;
    updateEmployee.mutate(
      {
        id: employee.id,
        input: {
          name: values.name,
          role: values.role,
          ...(values.role === "EMPLOYEE" && { permissions: values.permissions, locationIds: values.locationIds }),
        },
      },
      {
        onSuccess: () => {
          toast.success(signsOut ? `Saved. ${values.name} will need to sign in again.` : "Saved.");
          onOpenChange(false);
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't save the changes."),
      },
    );
  });

  return (
    <>
      <Dialog open={!!employee} onOpenChange={(open) => (open ? onOpenChange(true) : requestClose())}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Edit {name}</DialogTitle>
            <DialogDescription>{employee?.email}</DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} noValidate className="contents">
            <DialogBody>
              <div className="flex flex-col gap-1.5">
                <FloatingLabelInput
                  label="Name"
                  icon={<User className="size-4" />}
                  error={errors.name?.message}
                  // A name belongs to the person's account: you can only fix it before they've joined.
                  readOnly={employee?.status !== "INVITED"}
                  {...register("name")}
                />
                {employee?.status !== "INVITED" && (
                  <p className="text-xs text-muted-foreground">They manage their own name in their account.</p>
                )}
              </div>
              <RoleSelectField
                control={control}
                name="role"
                error={errors.role?.message}
                lockedReason={isSelf ? "You can't change your own role." : undefined}
                idPrefix="edit"
              />

              <AnimatePresence initial={false} mode="wait">
                {isEmployee ? (
                  <motion.div key="permissions" {...reveal} className="flex flex-col gap-5">
                    <Controller
                      control={control}
                      name="permissions"
                      render={({ field }) => (
                        <PermissionsFieldset value={field.value} onChange={field.onChange} idPrefix="edit" />
                      )}
                    />
                    <Controller
                      control={control}
                      name="locationIds"
                      render={({ field }) => (
                        <LocationAccessFieldset value={field.value} onChange={field.onChange} idPrefix="edit" />
                      )}
                    />
                  </motion.div>
                ) : (
                  <motion.p key="admin" {...reveal} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldCheck className="size-3.5" />
                    Admins can do everything, everywhere, including inventory, purchasing and costs.
                  </motion.p>
                )}
              </AnimatePresence>

              <AnimatePresence initial={false}>
                {signsOut && (
                  <motion.div key="signs-out" {...reveal}>
                    <Alert>
                      <LogOut />
                      <AlertDescription>
                        Saving signs {name} out of every device, so the change applies right away.
                      </AlertDescription>
                    </Alert>
                  </motion.div>
                )}
              </AnimatePresence>
            </DialogBody>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={requestClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!isDirty || updateEmployee.isPending}>
                {updateEmployee.isPending && <Spinner data-icon="inline-start" />}
                {updateEmployee.isPending ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmingDiscard} onOpenChange={setConfirmingDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard changes?</AlertDialogTitle>
            <AlertDialogDescription>Your changes to {name} haven&apos;t been saved.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirmingDiscard(false);
                onOpenChange(false);
              }}
            >
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
