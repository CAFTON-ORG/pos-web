import { ApiError, apiClient } from "@/lib/api/client";
import type { AuthResult, Me } from "../types";

type VerificationTokenResponse = { verificationToken: string };

const refreshOnce = () => apiClient.post<AuthResult>("/api/auth/refresh");

export const authService = {
  login: (email: string, password: string) => apiClient.post<AuthResult>("/api/auth/login", { email, password }),

  /** `acceptTerms`: the Terms checkbox, from sign-up or an invite; needed for a Google account new to the POS. */
  signInWithGoogle: (idToken: string, acceptTerms?: boolean) =>
    apiClient.post<AuthResult>("/api/auth/google", { idToken, ...(acceptTerms && { acceptTerms }) }),

  acceptInvite: (token: string, password: string, confirmPassword: string, acceptTerms: boolean) =>
    apiClient.post<AuthResult>("/api/auth/invite/accept", { token, password, confirmPassword, acceptTerms }),

  /** A fresh access token (see refreshSession). */
  refresh: () => authService.refreshSession().then((r) => r.accessToken),

  // No body needed on web: the refresh token travels via the httpOnly cookie,
  // forwarded automatically by the browser on this same-origin request.
  // The answer says which business the new session works in.
  refreshSession: async (): Promise<AuthResult> => {
    try {
      return await refreshOnce();
    } catch (error) {
      // 409: another request from this browser rotated the session a moment
      // ago and already set the new cookie — trying again uses that one.
      if (error instanceof ApiError && error.status === 409) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return refreshOnce();
      }
      throw error;
    }
  },

  /** Sign-up step 1: emails a code. The same reply whether or not the email has an account. */
  startSignUp: (email: string) => apiClient.post<string>("/api/auth/sign-up", { email }),

  /** Sign-up step 2: the code with the name and password make the account and sign it in. */
  finishSignUp: (input: {
    email: string;
    code: string;
    name: string;
    password: string;
    confirmPassword: string;
    acceptTerms: boolean;
  }) =>
    apiClient.post<AuthResult>("/api/auth/sign-up/verify", input),

  logout: () => apiClient.post<string>("/api/auth/logout"),

  logoutAll: (accessToken: string) => apiClient.post<string>("/api/auth/logout-all", undefined, { accessToken }),

  me: (accessToken: string) => apiClient.get<Me>("/api/auth/me", { accessToken }),

  changePassword: (
    accessToken: string,
    input: { currentPassword?: string; password: string; confirmPassword: string },
  ) => apiClient.patch<AuthResult>("/api/auth/me/password", input, { accessToken }),

  sendResetPasswordOtp: (email: string) =>
    apiClient.post<string>("/api/auth/forgot-password/send-otp", { email }),

  verifyResetPasswordOtp: (email: string, otp: string) =>
    apiClient.post<VerificationTokenResponse>("/api/auth/forgot-password/verify-otp", { email, otp }),

  resetPassword: (verificationToken: string, password: string, confirmPassword: string) =>
    apiClient.post<AuthResult>("/api/auth/forgot-password/reset", { verificationToken, password, confirmPassword }),
};
