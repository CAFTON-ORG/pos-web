"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Check, CircleCheck, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { FloatingLabelInput, FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useSendResetPasswordOtp, useVerifyResetPasswordOtp, useResetPassword } from "../hooks/use-forgot-password";
import { useRequireGuest } from "../hooks/use-require-guest";
import {
  emailSchema,
  otpSchema,
  resetPasswordSchema,
  type EmailInput,
  type OtpInput,
  type ResetPasswordInput,
} from "../schemas/auth.schema";
import { AuthPageHeader } from "./auth-page-header";
import { FormError, errorMessage } from "./form-error";
import { PasswordChecklist } from "./password-checklist";

/** Seconds before "Resend code" can be pressed again. */
const RESEND_COOLDOWN = 30;

type Step =
  | { name: "email" }
  | { name: "otp"; email: string }
  | { name: "password"; verificationToken: string }
  | { name: "done" };

const STEP_INDEX: Record<Step["name"], number> = { email: 0, otp: 1, password: 2, done: 3 };

export function ForgotPasswordForm() {
  const [redirecting, setRedirecting] = useState(false);
  const [step, setStep] = useState<Step>({ name: "email" });
  // A successful reset signs this device in; stay on the "done" step instead
  // of being bounced to the dashboard the moment the session appears.
  useRequireGuest(redirecting || step.name === "done");
  const router = useRouter();

  if (redirecting) return <SplashScreen />;

  return (
    <div className="flex flex-col gap-8">
      <StepIndicator current={STEP_INDEX[step.name]} />

      {/* Keyed by step, so each one slides in as it takes over. */}
      <div
        key={step.name}
        className="flex flex-col gap-8 animate-in fade-in-0 slide-in-from-right-4 duration-300 motion-reduce:animate-none"
      >
        {step.name === "email" && <EmailStep onSent={(email) => setStep({ name: "otp", email })} />}
        {step.name === "otp" && (
          <OtpStep
            email={step.email}
            onVerified={(verificationToken) => setStep({ name: "password", verificationToken })}
            onBack={() => setStep({ name: "email" })}
          />
        )}
        {step.name === "password" && (
          <PasswordStep
            verificationToken={step.verificationToken}
            onReset={() => setStep({ name: "done" })}
            onRestart={() => setStep({ name: "email" })}
          />
        )}
        {step.name === "done" && (
          <DoneStep
            onContinue={() => {
              setRedirecting(true);
              router.push(ROUTES.dashboard);
            }}
          />
        )}
      </div>

      {step.name !== "done" && (
        <p className="text-center text-sm text-muted-foreground">
          Remembered your password?{" "}
          <Link href={ROUTES.login} className="text-foreground underline underline-offset-4">
            Back to sign in
          </Link>
        </p>
      )}
    </div>
  );
}

const STEPS = ["Email", "Code", "Password"];

/** 1 Email → 2 Code → 3 Password. `current` past the last step means all done. */
function StepIndicator({ current }: { current: number }) {
  return (
    <ol aria-label="Reset progress" className="flex items-center gap-2">
      {STEPS.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "upcoming";
        return (
          <li
            key={label}
            aria-current={state === "current" ? "step" : undefined}
            className={cn("flex items-center gap-2", i < STEPS.length - 1 && "flex-1")}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium transition-colors duration-300",
                state === "done" && "border-primary bg-primary text-primary-foreground",
                state === "current" && "border-primary text-foreground ring-3 ring-ring/30",
                state === "upcoming" && "text-muted-foreground",
              )}
            >
              {state === "done" ? <Check className="size-3.5" /> : i + 1}
              <span className="sr-only">{state === "done" ? " (done)" : state === "current" ? " (current)" : ""}</span>
            </span>
            <span className={cn("text-xs", state === "upcoming" ? "text-muted-foreground" : "font-medium")}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn("h-px min-w-3 flex-1 transition-colors duration-300", i < current ? "bg-primary" : "bg-border")}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const sendOtp = useSendResetPasswordOtp();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailInput>({ resolver: zodResolver(emailSchema) });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    sendOtp.mutate(values.email, {
      // The API gives the same reply whether or not the account exists.
      onSuccess: () => onSent(values.email),
      onError: (error) => setFormError(errorMessage(error)),
    });
  });

  return (
    <>
      <AuthPageHeader
        title="Reset your password"
        description="Enter the email you sign in with and we'll send you a 6-digit code."
      />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <FormError title="Couldn't send the code">{formError}</FormError>}
        <FloatingLabelInput
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          icon={<Mail className="size-4" />}
          error={errors.email?.message}
          {...register("email")}
        />
        <SubmitButton pending={sendOtp.isPending} pendingLabel="Sending code…">
          Send code
        </SubmitButton>
      </form>
    </>
  );
}

function OtpStep({
  email,
  onVerified,
  onBack,
}: {
  email: string;
  onVerified: (verificationToken: string) => void;
  onBack: () => void;
}) {
  const verifyOtp = useVerifyResetPasswordOtp();
  const sendOtp = useSendResetPasswordOtp();
  const [formError, setFormError] = useState<string | null>(null);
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
  } = useForm<OtpInput>({ resolver: zodResolver(otpSchema), defaultValues: { email, otp: "" } });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    verifyOtp.mutate(values, {
      onSuccess: (result) => onVerified(result.verificationToken),
      onError: (error) => {
        setFormError(errorMessage(error));
        setValue("otp", "");
      },
    });
  });

  function resend() {
    setFormError(null);
    sendOtp.mutate(email, {
      onSuccess: () => {
        toast.success("We sent a new code.");
        setValue("otp", "");
        setCooldown(RESEND_COOLDOWN);
      },
      onError: (error) => setFormError(errorMessage(error)),
    });
  }

  const invalid = !!errors.otp || !!formError;

  return (
    <>
      <AuthPageHeader
        title="Check your email"
        description={
          <>
            If <span className="font-medium text-foreground">{email}</span> has an account, we sent it a 6-digit
            code. It expires in 10 minutes.
          </>
        }
      />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <FormError title="That code didn't work">{formError}</FormError>}

        <div className="flex flex-col gap-1.5">
          <Controller
            control={control}
            name="otp"
            render={({ field }) => (
              <InputOTP
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                autoComplete="one-time-code"
                autoFocus
                aria-label="6-digit code"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                onComplete={() => onSubmit()}
                disabled={verifyOtp.isPending}
                containerClassName="justify-center gap-2"
              >
                {[0, 3].map((start, group) => (
                  <div key={start} className="contents">
                    {group > 0 && <InputOTPSeparator />}
                    <InputOTPGroup>
                      {[start, start + 1, start + 2].map((index) => (
                        <InputOTPSlot key={index} index={index} aria-invalid={invalid} className="size-12 text-lg" />
                      ))}
                    </InputOTPGroup>
                  </div>
                ))}
              </InputOTP>
            )}
          />
          {errors.otp && <p className="text-center text-sm text-destructive">{errors.otp.message}</p>}
        </div>

        <SubmitButton pending={verifyOtp.isPending} pendingLabel="Checking…">
          Verify code
        </SubmitButton>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Button type="button" variant="link" className="h-auto px-0 text-muted-foreground" onClick={onBack}>
            Use a different email
          </Button>
          <Button
            type="button"
            variant="link"
            className="h-auto px-0"
            disabled={cooldown > 0 || sendOtp.isPending}
            onClick={resend}
          >
            {sendOtp.isPending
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

function PasswordStep({
  verificationToken,
  onReset,
  onRestart,
}: {
  verificationToken: string;
  onReset: () => void;
  onRestart: () => void;
}) {
  const resetPassword = useResetPassword();
  const [failure, setFailure] = useState<{ message: string; expired: boolean } | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { verificationToken, password: "", confirmPassword: "" },
  });
  const [password, confirmPassword] = useWatch({ control, name: ["password", "confirmPassword"] });

  const onSubmit = handleSubmit((values) => {
    setFailure(null);
    resetPassword.mutate(values, {
      onSuccess: onReset,
      onError: (error) =>
        setFailure({
          message: errorMessage(error),
          // The verified code only lasts so long; past that, start again.
          expired: error instanceof ApiError && error.status === 401,
        }),
    });
  });

  return (
    <>
      <AuthPageHeader
        title="Choose a new password"
        description="You'll stay signed in on this device. Every other device will be signed out."
      />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {failure && (
          <FormError title="Couldn't reset your password">
            {failure.message}{" "}
            {failure.expired && (
              <Button type="button" variant="link" className="h-auto p-0 text-destructive underline" onClick={onRestart}>
                Start over
              </Button>
            )}
          </FormError>
        )}
        <FloatingLabelPasswordInput
          label="New password"
          autoComplete="new-password"
          autoFocus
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
        <PasswordChecklist password={password} confirmPassword={confirmPassword} />
        <SubmitButton pending={resetPassword.isPending} pendingLabel="Saving…">
          Reset password
        </SubmitButton>
      </form>
    </>
  );
}

function DoneStep({ onContinue }: { onContinue: () => void }) {
  return (
    <>
      <div className="flex flex-col gap-4">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-success/10 text-success animate-in zoom-in-50 duration-300 motion-reduce:animate-none">
          <CircleCheck className="size-6" />
        </span>
        <AuthPageHeader
          title="Password updated"
          description="You're signed in on this device. Use your new password next time."
        />
      </div>
      <Button type="button" size="lg" className="h-11 w-full" autoFocus onClick={onContinue}>
        Continue to Cafton POS
      </Button>
    </>
  );
}

function SubmitButton({
  pending,
  pendingLabel,
  children,
}: {
  pending: boolean;
  pendingLabel: string;
  children: ReactNode;
}) {
  return (
    <Button type="submit" size="lg" disabled={pending} className="h-11 w-full">
      {pending && <Spinner data-icon="inline-start" />}
      {pending ? pendingLabel : children}
    </Button>
  );
}
