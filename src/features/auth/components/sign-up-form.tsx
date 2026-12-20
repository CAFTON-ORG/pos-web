"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Lock, Mail, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FloatingLabelInput, FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { rememberBusinessName } from "@/features/businesses/lib/pending-business-name";
import { useFinishSignUp, useStartSignUp } from "../hooks/use-login";
import { useRequireGuest } from "../hooks/use-require-guest";
import {
  signUpCodeSchema,
  signUpSchema,
  TERMS_REQUIRED,
  type SignUpCodeInput,
  type SignUpInput,
} from "../schemas/auth.schema";
import { AuthPageHeader } from "./auth-page-header";
import { FormError, errorMessage } from "./form-error";
import { GoogleSignInButton } from "./google-sign-in-button";
import { OrDivider } from "./or-divider";
import { OtpCodeField } from "./otp-code-field";
import { PasswordChecklist } from "./password-checklist";
import { TermsCheckbox } from "./terms-checkbox";

/** Seconds before "Resend code" can be pressed again. */
const RESEND_COOLDOWN = 30;

/**
 * Creating an account (pos-web#172): name, email and password, then the
 * 6-digit code emailed to prove the address. The password only goes to the
 * API with the code. Signed in, a new account has no business yet: the
 * dashboard sends it on to create one (or to its invitations).
 */
export function SignUpForm({ defaultEmail = "", businessName = "" }: { defaultEmail?: string; businessName?: string }) {
  const [redirecting, setRedirecting] = useState(false);
  const [details, setDetails] = useState<SignUpInput | null>(null);
  useRequireGuest(redirecting);
  const router = useRouter();

  // From the landing page's form: the name waits for "Set up your business".
  useEffect(() => {
    if (businessName) rememberBusinessName(businessName);
  }, [businessName]);

  function goOn() {
    setRedirecting(true);
    router.push(ROUTES.dashboard);
  }

  if (redirecting) return <SplashScreen />;

  return (
    <div
      key={details ? "code" : "details"}
      className="flex flex-col gap-8 animate-in fade-in-0 slide-in-from-right-4 duration-300 motion-reduce:animate-none"
    >
      {details ? (
        <CodeStep details={details} onBack={() => setDetails(null)} onSignedIn={goOn} />
      ) : (
        <DetailsStep defaultEmail={defaultEmail} onSent={setDetails} onGoogle={goOn} />
      )}
    </div>
  );
}

function DetailsStep({
  defaultEmail,
  onSent,
  onGoogle,
}: {
  defaultEmail: string;
  onSent: (details: SignUpInput) => void;
  onGoogle: () => void;
}) {
  const startSignUp = useStartSignUp();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: defaultEmail, password: "", confirmPassword: "", acceptTerms: false },
  });
  const [password, confirmPassword, acceptTerms] = useWatch({
    control,
    name: ["password", "confirmPassword", "acceptTerms"],
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    startSignUp.mutate(values.email, {
      onSuccess: () => onSent(values),
      onError: (error) => setFormError(errorMessage(error)),
    });
  });

  return (
    <>
      <AuthPageHeader title="Create your account" description="Set up Cafton POS for your business in a few minutes." />
      <div className="flex flex-col gap-6">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {formError && <FormError title="Couldn't send the code">{formError}</FormError>}
          <FloatingLabelInput
            label="Your name"
            autoComplete="name"
            autoFocus
            icon={<UserRound className="size-4" />}
            error={errors.name?.message}
            {...register("name")}
          />
          <FloatingLabelInput
            label="Email"
            type="email"
            autoComplete="email"
            icon={<Mail className="size-4" />}
            error={errors.email?.message}
            {...register("email")}
          />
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
          <PasswordChecklist password={password} confirmPassword={confirmPassword} />
          <Controller
            control={control}
            name="acceptTerms"
            render={({ field }) => (
              <TermsCheckbox checked={field.value} onCheckedChange={field.onChange} error={errors.acceptTerms?.message} />
            )}
          />
          <Button type="submit" size="lg" disabled={startSignUp.isPending} className="h-11 w-full">
            {startSignUp.isPending && <Spinner data-icon="inline-start" />}
            {startSignUp.isPending ? "Sending code…" : "Continue"}
          </Button>
        </form>

        <OrDivider />
        <GoogleSignInButton
          onSuccess={onGoogle}
          onError={setFormError}
          acceptTerms={acceptTerms}
          onTermsMissing={() => setError("acceptTerms", { message: TERMS_REQUIRED })}
        />

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href={ROUTES.login} className="text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </>
  );
}

function CodeStep({
  details,
  onBack,
  onSignedIn,
}: {
  details: SignUpInput;
  onBack: () => void;
  onSignedIn: () => void;
}) {
  const finishSignUp = useFinishSignUp();
  const startSignUp = useStartSignUp();
  const [failure, setFailure] = useState<{ message: string; exists: boolean } | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SignUpCodeInput>({ resolver: zodResolver(signUpCodeSchema), defaultValues: { code: "" } });

  const onSubmit = handleSubmit(({ code }) => {
    setFailure(null);
    finishSignUp.mutate(
      { ...details, code },
      {
        onSuccess: onSignedIn,
        onError: (error) => {
          // 409: the email already has an account (only the code's holder learns that).
          setFailure({ message: errorMessage(error), exists: error instanceof ApiError && error.status === 409 });
          setValue("code", "");
        },
      },
    );
  });

  function resend() {
    setFailure(null);
    startSignUp.mutate(details.email, {
      onSuccess: () => {
        toast.success("We sent a new code.");
        setValue("code", "");
        setCooldown(RESEND_COOLDOWN);
      },
      onError: (error) => setFailure({ message: errorMessage(error), exists: false }),
    });
  }

  return (
    <>
      <AuthPageHeader
        title="Check your email"
        description={
          <>
            We sent a 6-digit code to <span className="font-medium text-foreground">{details.email}</span>. It expires
            in 10 minutes.
          </>
        }
      />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {failure && (
          <FormError title={failure.exists ? "You already have an account" : "That code didn't work"}>
            {failure.message}{" "}
            {failure.exists && (
              <Link href={ROUTES.login} className="underline underline-offset-4">
                Sign in
              </Link>
            )}
          </FormError>
        )}

        <div className="flex flex-col gap-1.5">
          <Controller
            control={control}
            name="code"
            render={({ field }) => (
              <OtpCodeField
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                onComplete={() => onSubmit()}
                disabled={finishSignUp.isPending}
                invalid={!!errors.code || !!failure}
              />
            )}
          />
          {errors.code && <p className="text-center text-sm text-destructive">{errors.code.message}</p>}
        </div>

        <Button type="submit" size="lg" disabled={finishSignUp.isPending} className="h-11 w-full">
          {finishSignUp.isPending && <Spinner data-icon="inline-start" />}
          {finishSignUp.isPending ? "Creating your account…" : "Create account"}
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Button type="button" variant="link" className="h-auto px-0 text-muted-foreground" onClick={onBack}>
            Use a different email
          </Button>
          <Button
            type="button"
            variant="link"
            className="h-auto px-0"
            disabled={cooldown > 0 || startSignUp.isPending}
            onClick={resend}
          >
            {startSignUp.isPending
              ? "Sending…"
              : cooldown > 0
                ? `Resend code in 0:${String(cooldown).padStart(2, "0")}`
                : "Resend code"}
          </Button>
        </div>
      </form>
    </>
  );
}
