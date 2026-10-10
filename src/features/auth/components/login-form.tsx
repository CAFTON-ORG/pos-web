"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingLabelInput, FloatingLabelPasswordInput } from "@/components/shared/floating-label-input";
import { SplashScreen } from "@/components/shared/splash-screen";
import { Separator } from "@/components/ui/separator";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/constants/routes";
import { useLogin } from "../hooks/use-login";
import { useRequireGuest } from "../hooks/use-require-guest";
import { loginSchema, type LoginInput } from "../schemas/auth.schema";
import { GoogleSignInButton } from "./google-sign-in-button";

export function LoginForm() {
  // Covers the gap between "we know where you're going" and the new route
  // actually taking over — without it the form just sits there mid-navigation.
  const [redirecting, setRedirecting] = useState(false);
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
    login.mutate(values, {
      onSuccess: goToDashboard,
      onError: (error) => {
        toast.error(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
      },
    });
  });

  if (redirecting) return <SplashScreen />;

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
          className="self-end text-sm text-muted-foreground hover:text-foreground"
        >
          Forgot password?
        </Link>
      </div>

      <Button type="submit" disabled={login.isPending} className="w-full">
        {login.isPending ? "Signing in…" : "Sign in"}
      </Button>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">OR</span>
        <Separator className="flex-1" />
      </div>
      <GoogleSignInButton onSuccess={goToDashboard} />

      <p className="text-center text-sm text-muted-foreground">
        No account yet? Ask your store admin to add you.
      </p>
    </form>
  );
}
