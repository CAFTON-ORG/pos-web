"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Mail, MailWarning, RotateCw, User } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { ApiError } from "@/lib/api/client";
import { DURATION, EASE } from "@/lib/motion";
import { useInviteEmployee, useResendInvite } from "../hooks/use-employee-mutations";
import { emptyInviteForm, inviteEmployeeSchema, type InviteEmployeeFormValues } from "../schemas/employee.schema";
import { displayName } from "../lib/format";
import { LocationAccessFieldset } from "./location-access-fieldset";
import { PermissionsFieldset } from "./permissions-fieldset";
import { RoleSelectField } from "./role-select-field";
import type { Employee } from "../types";

/**
 * Add someone: name, email, role, and for an employee their inventory access,
 * all in one go. A duplicate email shows under the Email field. "Send and add
 * another" keeps the role and access for the next person. If the email didn't
 * go out, the dialog stays open to resend it.
 */
export function InviteEmployeeDialog({
  open,
  onOpenChange,
  onInvited,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Each account created, so the list can point it out. */
  onInvited?: (employee: Employee) => void;
}) {
  const inviteEmployee = useInviteEmployee();
  const resend = useResendInvite();
  // Added, but the email didn't send.
  const [unsent, setUnsent] = useState<Employee | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<InviteEmployeeFormValues>({
    resolver: zodResolver(inviteEmployeeSchema),
    defaultValues: emptyInviteForm,
  });
  const isEmployee = useWatch({ control, name: "role" }) === "EMPLOYEE";

  function close() {
    reset(emptyInviteForm);
    setUnsent(null);
    onOpenChange(false);
  }

  const onSubmit = handleSubmit((values, event) => {
    // Which button sent it: "Send and add another" keeps the dialog open.
    const submitter = (event?.nativeEvent as SubmitEvent | undefined)?.submitter;
    const another = submitter?.getAttribute("value") === "another";
    inviteEmployee.mutate(
      {
        ...values,
        permissions: values.role === "EMPLOYEE" ? values.permissions : undefined,
        locationIds: values.role === "EMPLOYEE" ? values.locationIds : undefined,
      },
      {
        onSuccess: ({ user, inviteSent }) => {
          onInvited?.(user);
          if (!inviteSent) {
            setUnsent(user);
            return;
          }
          toast.success(`Invite sent to ${user.email}.`);
          if (another) {
            reset({
              ...emptyInviteForm,
              role: values.role,
              permissions: values.permissions,
              locationIds: values.locationIds,
            });
            setTimeout(() => setFocus("name"));
          } else close();
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 409) {
            setError("email", { message: error.message }, { shouldFocus: true });
          } else if (error instanceof ApiError && error.status === 400 && /email/i.test(error.message)) {
            setError("email", { message: "Enter a valid email address." }, { shouldFocus: true });
          } else {
            toast.error(error instanceof ApiError ? error.message : "Couldn't add the employee.");
          }
        },
      },
    );
  });

  function resendNow(employee: Employee) {
    resend.mutate(employee.id, {
      onSuccess: ({ inviteSent }) => {
        if (inviteSent) {
          toast.success(`Invite sent to ${employee.email}.`);
          close();
        } else toast.warning("It still didn't send. Check the mail settings, then try again from the list.");
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't resend the invite."),
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent size="lg">
        {unsent ? (
          <>
            <DialogHeader>
              <DialogTitle>{displayName(unsent)} was added</DialogTitle>
              <DialogDescription>Their account is ready, but the invite email didn&apos;t go out.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <Alert>
                <MailWarning />
                <AlertTitle>Invite not sent to {unsent.email}</AlertTitle>
                <AlertDescription>
                  This is usually the mail settings. Try again now, or later with &quot;Resend invite&quot; in the list.
                </AlertDescription>
              </Alert>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                Done
              </Button>
              <Button type="button" onClick={() => resendNow(unsent)} disabled={resend.isPending}>
                {resend.isPending ? <Spinner data-icon="inline-start" /> : <RotateCw data-icon="inline-start" />}
                {resend.isPending ? "Sending…" : "Resend now"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Add an employee</DialogTitle>
              <DialogDescription>
                New to Cafton POS: they&apos;ll get an email with a link to set their password (or they can sign in with
                Google). Already have an account: they&apos;ll get an invite to join this business and accept it when
                they sign in. Former members can be invited again.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={onSubmit} noValidate className="contents">
              <DialogBody>
                <FloatingLabelInput
                  label="Name"
                  autoFocus
                  icon={<User className="size-4" />}
                  error={errors.name?.message}
                  {...register("name")}
                />
                <FloatingLabelInput
                  label="Email"
                  type="email"
                  icon={<Mail className="size-4" />}
                  error={errors.email?.message}
                  {...register("email")}
                />
                <RoleSelectField control={control} name="role" error={errors.role?.message} idPrefix="invite" />

                <AnimatePresence initial={false} mode="wait">
                  {isEmployee && (
                    <motion.div
                      key="permissions"
                      className="flex flex-col gap-5"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: DURATION.base, ease: EASE }}
                    >
                      <Controller
                        control={control}
                        name="permissions"
                        render={({ field }) => (
                          <PermissionsFieldset value={field.value} onChange={field.onChange} idPrefix="invite" />
                        )}
                      />
                      <Controller
                        control={control}
                        name="locationIds"
                        render={({ field }) => (
                          <LocationAccessFieldset value={field.value} onChange={field.onChange} idPrefix="invite" />
                        )}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </DialogBody>

              <DialogFooter>
                <Button
                  type="submit"
                  variant="outline"
                  name="intent"
                  value="another"
                  disabled={inviteEmployee.isPending}
                >
                  Send and add another
                </Button>
                <Button
                  type="submit"
                  name="intent"
                  value="send"
                  disabled={inviteEmployee.isPending}
                >
                  {inviteEmployee.isPending && <Spinner data-icon="inline-start" />}
                  {inviteEmployee.isPending ? "Sending invite…" : "Send invite"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
