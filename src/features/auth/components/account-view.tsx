"use client";

import { useState } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { useMe } from "../hooks/use-me";
import { useChangePassword, useLogoutAll } from "../hooks/use-login";
import { changePasswordSchema, type ChangePasswordInput } from "../schemas/auth.schema";
import { ROLE_LABELS, type Me } from "../types";

/** The signed-in user's own account: who they are, their password, and a way
 * to sign out of every device (e.g. after using a register they don't trust). */
export function AccountView() {
  const { data: me, isLoading } = useMe();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {isLoading || !me ? (
        <AccountSkeleton />
      ) : (
        <>
          <div className="flex items-center gap-4">
            <PersonAvatar name={me.name} email={me.email} seed={me.id} className="size-16 text-xl" />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight">{me.name}</h1>
                <Badge variant="secondary">{ROLE_LABELS[me.role]}</Badge>
              </div>
              <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="size-3.5 shrink-0" />
                <span className="truncate">{me.email}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Signs in with {me.providers.map((p) => (p === "LOCAL" ? "password" : "Google")).join(" and ") || "—"}
              </p>
            </div>
          </div>

          <ChangePasswordCard me={me} />
          <SignOutEverywhereCard />
        </>
      )}
    </div>
  );
}

/** `#security` (the header's Account settings) lands here. */
function ChangePasswordCard({ me }: { me: Me }) {
  const hasPassword = me.providers.includes("LOCAL");
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema(hasPassword)),
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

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
    <Card id="security" className="scroll-mt-20">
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
            <DialogDescription>You&apos;ll need to sign in again on every device, including this one.</DialogDescription>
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
      <Skeleton className="h-64 w-full rounded-3xl" />
      <Skeleton className="h-40 w-full rounded-3xl" />
    </div>
  );
}
