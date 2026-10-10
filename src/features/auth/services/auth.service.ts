import { ApiError, apiClient } from "@/lib/api/client";
import type { AuthResult, Me } from "../types";

type VerificationTokenResponse = { verificationToken: string };

const refreshOnce = () => apiClient.post<AuthResult>("/api/auth/refresh").then((r) => r.accessToken);

export const authService = {
  login: (email: string, password: string) => apiClient.post<AuthResult>("/api/auth/login", { email, password }),

  signInWithGoogle: (idToken: string) => apiClient.post<AuthResult>("/api/auth/google", { idToken }),

  acceptInvite: (token: string, password: string, confirmPassword: string) =>
    apiClient.post<AuthResult>("/api/auth/invite/accept", { token, password, confirmPassword }),

  // No body needed on web: the refresh token travels via the httpOnly cookie,
  // forwarded automatically by the browser on this same-origin request.
  refresh: async () => {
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
