"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FloatingLabelInput, FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ROUTES } from "@/constants/routes";
import { useLogin } from "../hooks/use-login";
import { useRequireGuest } from "../hooks/use-require-guest";
import { loginSchema, type LoginInput } from "../schemas/auth.schema";
import { FormError, errorMessage } from "./form-error";
import { GoogleSignInButton } from "./google-sign-in-button";
import { OrDivider } from "./or-divider";

export function LoginForm() {
  // Covers the gap between "we know where you're going" and the new route
  // actually taking over — without it the form just sits there mid-navigation.
  const [redirecting, setRedirecting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  useRequireGuest(redirecting);
  const router = useRouter();
  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  function goToDashboard() {
    setRedirecting(true);
    router.push(ROUTES.dashboard);
  }

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    login.mutate(values, {
      onSuccess: goToDashboard,
      onError: (error) => setFormError(errorMessage(error)),
    });
  });

  if (redirecting) return <SplashScreen />;

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <FormError title="Couldn't sign you in">{formError}</FormError>}

        <FloatingLabelInput
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          icon={<Mail className="size-4" />}
          error={errors.email?.message}
          {...register("email")}
        />

        <div className="flex flex-col gap-2">
          <FloatingLabelPasswordInput
            label="Password"
            autoComplete="current-password"
            icon={<Lock className="size-4" />}
            error={errors.password?.message}
            {...register("password")}
          />
          <Link
            href={ROUTES.forgotPassword}
            className="self-end rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={login.isPending} className="h-11 w-full">
          {login.isPending && <Spinner data-icon="inline-start" />}
          {login.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <OrDivider />
      <GoogleSignInButton onSuccess={goToDashboard} onError={setFormError} />

      <p className="text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href={ROUTES.signUp} className="text-foreground underline underline-offset-4">
          Create an account
        </Link>
        . Joining a team? Use the invite your admin sent you.
      </p>
    </div>
  );
}
