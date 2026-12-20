"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/lib/auth/query-keys";
import { authService } from "../services/auth.service";
import { useSession, useSetSession } from "./use-session";
import type { AuthResult } from "../types";

/** What every sign-in mutation does on success: hold the new access token in
 * memory and refetch who we are. */
export function useStartSession() {
  const setSession = useSetSession();
  const queryClient = useQueryClient();

  return (result: AuthResult) => {
    setSession({ accessToken: result.accessToken });
    queryClient.invalidateQueries({ queryKey: authKeys.me });
  };
}

/** Clears everything cached for this account. Every cached query is scoped to
 * whoever was signed in, and on a shared register none of it may leak into the
 * next person's session. */
function useEndSession() {
  const setSession = useSetSession();
  const queryClient = useQueryClient();

  return () => {
    queryClient.clear();
    // Set after clear(), which would otherwise wipe this right back out.
    setSession(null);
    // Stop Google One Tap from silently picking the last account on this browser.
    window.google?.accounts.id.disableAutoSelect();
  };
}

export function useLogin() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => authService.login(email, password),
    onSuccess: startSession,
  });
}

export function useSignInWithGoogle() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: ({ idToken, acceptTerms }: { idToken: string; acceptTerms?: boolean }) =>
      authService.signInWithGoogle(idToken, acceptTerms),
    onSuccess: startSession,
  });
}

export function useAcceptInvite() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: ({
      token,
      password,
      confirmPassword,
      acceptTerms,
    }: {
      token: string;
      password: string;
      confirmPassword: string;
      acceptTerms: boolean;
    }) => authService.acceptInvite(token, password, confirmPassword, acceptTerms),
    onSuccess: startSession,
  });
}

export function useStartSignUp() {
  return useMutation({ mutationFn: (email: string) => authService.startSignUp(email) });
}

export function useFinishSignUp() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: (input: {
      email: string;
      code: string;
      name: string;
      password: string;
      confirmPassword: string;
      acceptTerms: boolean;
    }) => authService.finishSignUp(input),
    onSuccess: startSession,
  });
}

export function useLogout() {
  const endSession = useEndSession();

  return useMutation({
    mutationFn: () => authService.logout(),
    // Best-effort: end the local session even if the request itself failed —
    // there's nothing else useful to do with a sign-out error client-side.
    onSettled: endSession,
  });
}

/** Signs this account out on every device, including this one. */
export function useLogoutAll() {
  const { data: session } = useSession();
  const endSession = useEndSession();

  return useMutation({
    mutationFn: () => authService.logoutAll(session!.accessToken),
    onSuccess: endSession,
  });
}

/** Changing the password signs out every other device; this one gets a fresh session. */
export function useChangePassword() {
  const { data: session } = useSession();
  const startSession = useStartSession();

  return useMutation({
    mutationFn: (input: { currentPassword?: string; password: string; confirmPassword: string }) =>
      authService.changePassword(session!.accessToken, input),
    onSuccess: startSession,
  });
}
