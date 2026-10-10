"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Mail, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FloatingLabelInput } from "@/components/shared/floating-label-input";
import { ApiError } from "@/lib/api/client";
import { useInviteEmployee } from "../hooks/use-employee-mutations";
import { emptyInviteForm, inviteEmployeeSchema, type InviteEmployeeFormValues } from "../schemas/employee.schema";
import { RoleSelectField } from "./role-select-field";

export function InviteEmployeeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const inviteEmployee = useInviteEmployee();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteEmployeeFormValues>({
    resolver: zodResolver(inviteEmployeeSchema),
    defaultValues: emptyInviteForm,
  });

  function close() {
    reset(emptyInviteForm);
    onOpenChange(false);
  }

  const onSubmit = handleSubmit((values) => {
    inviteEmployee.mutate(values, {
      onSuccess: ({ user, inviteSent }) => {
        if (inviteSent) toast.success(`Invite sent to ${user.email}.`);
        else toast.warning(`${user.name} was added, but the invite email didn't send. Use "Resend invite" to try again.`);
        close();
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't add the employee."),
    });
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add an employee</DialogTitle>
          <DialogDescription>
            They&apos;ll get an email with a link to set their password. They can also sign in with Google if this
            email is their Google account.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
          <RoleSelectField control={control} name="role" error={errors.role?.message} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={inviteEmployee.isPending}>
              {inviteEmployee.isPending ? "Sending invite…" : "Send invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
