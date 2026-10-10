"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, KeyRound, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingLabelInput, FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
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

type Step = { name: "email" } | { name: "otp"; email: string } | { name: "password"; verificationToken: string };

export function ForgotPasswordForm() {
  const [redirecting, setRedirecting] = useState(false);
  useRequireGuest(redirecting);
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "email" });

  return (
    <div className="flex flex-col gap-6">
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
          onReset={() => {
            setRedirecting(true);
            router.push(ROUTES.dashboard);
          }}
        />
      )}

      <p className="text-center text-sm text-muted-foreground">
        Remembered your password?{" "}
        <Link href={ROUTES.login} className="text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
  const sendOtp = useSendResetPasswordOtp();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EmailInput>({ resolver: zodResolver(emailSchema) });

  const onSubmit = handleSubmit((values) => {
    sendOtp.mutate(values.email, {
      onSuccess: (message) => {
        // The API gives the same reply whether or not the account exists.
        toast.success(message);
        onSent(values.email);
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FloatingLabelInput
        label="Email"
        type="email"
        autoComplete="email"
        icon={<Mail className="size-4" />}
        error={errors.email?.message}
        {...register("email")}
      />
      <Button type="submit" disabled={sendOtp.isPending} className="w-full">
        {sendOtp.isPending ? "Sending code…" : "Send reset code"}
      </Button>
    </form>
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OtpInput>({ resolver: zodResolver(otpSchema), defaultValues: { email } });

  const onSubmit = handleSubmit((values) => {
    verifyOtp.mutate(values, {
      onSuccess: (result) => onVerified(result.verificationToken),
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        If <span className="font-medium text-foreground">{email}</span> has an account, we sent it a 6-digit code.
      </p>
      <FloatingLabelInput
        label="Reset code"
        inputMode="numeric"
        maxLength={6}
        autoComplete="one-time-code"
        icon={<KeyRound className="size-4" />}
        error={errors.otp?.message}
        {...register("otp")}
      />
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} className="flex-1">
          Back
        </Button>
        <Button type="submit" disabled={verifyOtp.isPending} className="flex-1">
          {verifyOtp.isPending ? "Verifying…" : "Verify"}
        </Button>
      </div>
    </form>
  );
}

function PasswordStep({ verificationToken, onReset }: { verificationToken: string; onReset: () => void }) {
  const resetPassword = useResetPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { verificationToken },
  });

  const onSubmit = handleSubmit((values) => {
    resetPassword.mutate(values, {
      onSuccess: () => {
        toast.success("Password reset. You're signed in on this device.");
        onReset();
      },
      onError: (error) => toast.error(error instanceof ApiError ? error.message : "Something went wrong."),
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
      <Button type="submit" disabled={resetPassword.isPending} className="w-full">
        {resetPassword.isPending ? "Resetting…" : "Reset password"}
      </Button>
    </form>
  );
}
