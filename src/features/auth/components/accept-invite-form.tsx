"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { useAcceptInvite } from "../hooks/use-login";
import { useRequireGuest } from "../hooks/use-require-guest";
import { acceptInviteSchema, type AcceptInviteInput } from "../schemas/auth.schema";
import { GoogleSignInButton } from "./google-sign-in-button";

/** Landing page for the link in an employee's invite email. Setting a password
 * activates the account; so does signing in with Google using the invited
 * email, which is offered as the alternative. */
export function AcceptInviteForm({ token }: { token: string | null }) {
  const [redirecting, setRedirecting] = useState(false);
  useRequireGuest(redirecting);
  const router = useRouter();
  const acceptInvite = useAcceptInvite();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AcceptInviteInput>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { token: token ?? "" },
  });

  function goToDashboard() {
    setRedirecting(true);
    router.push(ROUTES.dashboard);
  }

  const onSubmit = handleSubmit((values) => {
    acceptInvite.mutate(values, {
      onSuccess: () => {
        toast.success("You're all set. Welcome to Cafton POS.");
        goToDashboard();
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
    });
  });

  if (redirecting) return <SplashScreen />;

  if (!token) {
    return (
      <div className="flex flex-col gap-4 text-center text-sm text-muted-foreground">
        <p>This link is missing its invite code. Open the link from your invite email again, or ask your admin to resend it.</p>
        <Link href={ROUTES.login} className="text-foreground underline underline-offset-4">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FloatingLabelPasswordInput
        label="Password"
        autoComplete="new-password"
        icon={<Lock className="size-4" />}
        error={errors.password?.message}
        {...register("password")}
      />
      <FloatingLabelPasswordInput
        label="Confirm password"
        autoComplete="new-password"
        icon={<Lock className="size-4" />}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button type="submit" disabled={acceptInvite.isPending} className="w-full">
        {acceptInvite.isPending ? "Setting up…" : "Set password and sign in"}
      </Button>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">OR</span>
        <Separator className="flex-1" />
      </div>
      <GoogleSignInButton onSuccess={goToDashboard} />
      <p className="text-center text-xs text-muted-foreground">Use the Google account for the email you were invited with.</p>
    </form>
  );
}
