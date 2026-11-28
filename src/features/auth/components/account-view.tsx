"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock, LogOut, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { useMe } from "../hooks/use-me";
import { useChangePassword, useLogoutAll } from "../hooks/use-login";
import { changePasswordSchema, type ChangePasswordInput } from "../schemas/auth.schema";
import { MEMBERSHIP_ROLE_LABELS, ROLE_LABELS, type Me } from "../types";

/**
 * Settings → Account → Profile: who you are on this POS. Name and email are
 * set by an admin (Employees & Users), so they're shown, not edited, here.
 */
export function ProfileSettings() {
  const { data: me, isLoading } = useMe();
  if (isLoading || !me) return <AccountSkeleton />;
  const who = me.role === "ADMIN" ? "Change them under Employees & Users." : "Ask an admin to change them.";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <PersonAvatar name={me.name} email={me.email} seed={me.id} className="size-16 text-xl" />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-lg font-semibold">{me.name}</span>
            <Badge variant="secondary">
              {me.membershipRole ? MEMBERSHIP_ROLE_LABELS[me.membershipRole] : ROLE_LABELS[me.role]}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            Signs in with {me.providers.map((p) => (p === "LOCAL" ? "password" : "Google")).join(" and ") || "—"}
          </span>
        </div>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="profile-name">Name</FieldLabel>
          <Input id="profile-name" value={me.name} readOnly className="bg-muted" />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-email">Email</FieldLabel>
          <InputGroup className="bg-muted">
            <InputGroupAddon>
              <Mail />
            </InputGroupAddon>
            <InputGroupInput id="profile-email" value={me.email} readOnly />
          </InputGroup>
          <FieldDescription>{who}</FieldDescription>
        </Field>
      </FieldGroup>
    </div>
  );
}

/**
 * Settings → Account → Security: your password, and signing out of every
 * device. Whether the password form has anything typed in is reported
 * (`onDirty`), so closing Settings asks before throwing it away.
 */
export function SecuritySettings({ onDirty }: { onDirty?: (dirty: boolean) => void }) {
  const { data: me, isLoading } = useMe();
  if (isLoading || !me) return <AccountSkeleton />;
  return (
    <div className="flex flex-col gap-4">
      <ChangePasswordCard me={me} onDirty={onDirty} />
      <SignOutEverywhereCard />
    </div>
  );
}

function ChangePasswordCard({ me, onDirty }: { me: Me; onDirty?: (dirty: boolean) => void }) {
  const hasPassword = me.providers.includes("LOCAL");
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema(hasPassword)),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

  useEffect(() => onDirty?.(isDirty), [onDirty, isDirty]);

  const onSubmit = handleSubmit((values) => {
    changePassword.mutate(
      {
        currentPassword: hasPassword ? values.currentPassword : undefined,
        password: values.password,
        confirmPassword: values.confirmPassword,
      },
      {
        onSuccess: () => {
          toast.success(hasPassword ? "Password changed. Other devices were signed out." : "Password set.");
          reset();
        },
        onError: (error) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
      },
    );
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{hasPassword ? "Change password" : "Set a password"}</CardTitle>
        <CardDescription>
          {hasPassword
            ? "Changing it signs you out on every other device."
            : "You sign in with Google. Add a password to also sign in with your email."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {hasPassword && (
            <FloatingLabelPasswordInput
              label="Current password"
              autoComplete="current-password"
              icon={<Lock className="size-4" />}
              error={errors.currentPassword?.message}
              {...register("currentPassword")}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingLabelPasswordInput
              label="New password"
              autoComplete="new-password"
              icon={<Lock className="size-4" />}
              error={errors.password?.message}
              {...register("password")}
            />
            <FloatingLabelPasswordInput
              label="Confirm new password"
              autoComplete="new-password"
              icon={<Lock className="size-4" />}
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending ? "Saving…" : hasPassword ? "Change password" : "Set password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function SignOutEverywhereCard() {
  const router = useRouter();
  const logoutAll = useLogoutAll();
  const [confirming, setConfirming] = useState(false);

  function confirm() {
    logoutAll.mutate(undefined, {
      onSuccess: () => {
        toast.success("Signed out on every device.");
        router.push(ROUTES.login);
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign out everywhere</CardTitle>
        <CardDescription>
          Ends your session on every register and browser, including this one. Use it if you forgot to sign out
          somewhere.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-end">
        <Button variant="destructive" onClick={() => setConfirming(true)}>
          <LogOut className="size-4" /> Sign out everywhere
        </Button>
      </CardContent>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign out everywhere?</DialogTitle>
            <DialogDescription>
              You&apos;ll need to sign in again on every device, including this one.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={confirm} disabled={logoutAll.isPending}>
              {logoutAll.isPending ? "Signing out…" : "Sign out everywhere"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function AccountSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <Skeleton className="h-40 w-full rounded-3xl" />
    </div>
  );
}
