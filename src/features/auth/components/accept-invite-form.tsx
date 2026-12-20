"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Link2Off, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { useAcceptInvite } from "../hooks/use-login";
import { useRequireGuest } from "../hooks/use-require-guest";
import { acceptInviteSchema, TERMS_REQUIRED, type AcceptInviteInput } from "../schemas/auth.schema";
import { TermsCheckbox } from "./terms-checkbox";
import { AuthPageHeader } from "./auth-page-header";
import { FormError, errorMessage } from "./form-error";
import { GoogleSignInButton } from "./google-sign-in-button";
import { OrDivider } from "./or-divider";
import { PasswordChecklist } from "./password-checklist";

/** The API's answer for an invite that's unknown, used, or past its 72 hours. */
function isDeadInvite(error: unknown) {
  return error instanceof ApiError && error.status === 400 && /invite/i.test(error.message);
}

/** Landing page for the link in an employee's invite email: this is how staff
 * sign up, since admins create every account. Setting a password activates
 * the account; so does signing in with Google using the invited email, which
 * is offered as the alternative. */
export function AcceptInviteForm({ token }: { token: string | null }) {
  const [redirecting, setRedirecting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [inviteDead, setInviteDead] = useState(false);
  useRequireGuest(redirecting);
  const router = useRouter();
  const acceptInvite = useAcceptInvite();

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<AcceptInviteInput>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { token: token ?? "", password: "", confirmPassword: "", acceptTerms: false },
  });
  const [password, confirmPassword, acceptTerms] = useWatch({
    control,
    name: ["password", "confirmPassword", "acceptTerms"],
  });

  function goToDashboard() {
    setRedirecting(true);
    router.push(ROUTES.dashboard);
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    acceptInvite.mutate(values, {
      onSuccess: () => {
        toast.success("You're all set. Welcome to Cafton POS.");
        goToDashboard();
      },
      onError: (error) => {
        if (isDeadInvite(error)) setInviteDead(true);
        else setFormError(errorMessage(error));
      },
    });
  });

  if (redirecting) return <SplashScreen />;
  if (!token) return <DeadInvite reason="missing" />;
  if (inviteDead) return <DeadInvite reason="expired" />;

  return (
    <div className="flex flex-col gap-8">
      <AuthPageHeader
        title="Set up your account"
        description="You've been invited to Cafton POS. Choose a password to finish joining."
      />

      <div className="flex flex-col gap-6">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {formError && <FormError title="Couldn't set up your account">{formError}</FormError>}

          <FloatingLabelPasswordInput
            label="Password"
            autoComplete="new-password"
            autoFocus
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
          <PasswordChecklist password={password} confirmPassword={confirmPassword} />
          <Controller
            control={control}
            name="acceptTerms"
            render={({ field }) => (
              <TermsCheckbox checked={field.value} onCheckedChange={field.onChange} error={errors.acceptTerms?.message} />
            )}
          />

          <Button type="submit" size="lg" disabled={acceptInvite.isPending} className="h-11 w-full">
            {acceptInvite.isPending && <Spinner data-icon="inline-start" />}
            {acceptInvite.isPending ? "Setting up…" : "Create my account"}
          </Button>
        </form>

        <OrDivider />
        <div className="flex flex-col gap-2">
          <GoogleSignInButton
            onSuccess={goToDashboard}
            onError={setFormError}
            acceptTerms={acceptTerms}
            onTermsMissing={() => setError("acceptTerms", { message: TERMS_REQUIRED })}
          />
          <p className="text-center text-xs text-muted-foreground">
            Use the Google account for the email you were invited with.
          </p>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Already set up?{" "}
          <Link href={ROUTES.login} className="text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

function DeadInvite({ reason }: { reason: "missing" | "expired" }) {
  return (
    <Empty className="animate-in fade-in-0 p-0 duration-300">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Link2Off />
        </EmptyMedia>
        <EmptyTitle>{reason === "missing" ? "This link is incomplete" : "This invite has expired"}</EmptyTitle>
        <EmptyDescription>
          {reason === "missing"
            ? "The link is missing its invite code. Open it again from your invite email, or ask your store admin to resend it."
            : "Invite links work once and only for 72 hours. Ask your store admin to resend your invite, then use the new link."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="lg" className="h-11 w-full" render={<Link href={ROUTES.login} />} nativeButton={false}>
          Go to sign in
        </Button>
      </EmptyContent>
    </Empty>
  );
}
