"use client";

import { useMutation } from "@tanstack/react-query";
import { authService } from "../services/auth.service";
import { useStartSession } from "./use-login";

export function useSendResetPasswordOtp() {
  return useMutation({
    mutationFn: (email: string) => authService.sendResetPasswordOtp(email),
  });
}

export function useVerifyResetPasswordOtp() {
  return useMutation({
    mutationFn: ({ email, otp }: { email: string; otp: string }) => authService.verifyResetPasswordOtp(email, otp),
  });
}

export function useResetPassword() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: ({
      verificationToken,
      password,
      confirmPassword,
    }: {
      verificationToken: string;
      password: string;
      confirmPassword: string;
    }) => authService.resetPassword(verificationToken, password, confirmPassword),
    // A reset revokes every other session on the account and signs this
    // device in with a fresh one — refresh the local state to match.
    onSuccess: startSession,
  });
}
