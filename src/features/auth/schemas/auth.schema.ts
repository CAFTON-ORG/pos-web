import { z } from "zod";

const newPassword = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be at most 128 characters.");

const matchesPassword = {
  error: "Password and confirm password must match.",
  path: ["confirmPassword"],
};

export const emailSchema = z.object({
  email: z.email("Enter a valid email address."),
});
export type EmailInput = z.infer<typeof emailSchema>;

export const otpSchema = z.object({
  email: z.email(),
  otp: z.string().length(6, "Enter the 6-digit code."),
});
export type OtpInput = z.infer<typeof otpSchema>;

export const resetPasswordSchema = z
  .object({
    verificationToken: z.string(),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, matchesPassword);
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/** The Terms checkbox (TermsCheckbox): unticked by default, required. Same words as pos-api's refusal. */
export const TERMS_REQUIRED = "Agree to the Terms of Service and Privacy Policy to continue.";
const acceptTerms = z.boolean().refine((value) => value, TERMS_REQUIRED);

export const acceptInviteSchema = z
  .object({
    token: z.string(),
    password: newPassword,
    confirmPassword: z.string(),
    acceptTerms,
  })
  .refine((data) => data.password === data.confirmPassword, matchesPassword);
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** `requireCurrent` is false for a Google-only account setting its first password. */
export function changePasswordSchema(requireCurrent: boolean) {
  return z
    .object({
      currentPassword: requireCurrent ? z.string().min(1, "Enter your current password.") : z.string(),
      password: newPassword,
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, matchesPassword);
}
export type ChangePasswordInput = z.infer<ReturnType<typeof changePasswordSchema>>;

/** Sign-up step 1. The password is only sent with the code, in step 2. */
export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(100, "Keep your name under 100 characters."),
    email: z.email("Enter a valid email address."),
    password: newPassword,
    confirmPassword: z.string(),
    acceptTerms,
  })
  .refine((data) => data.password === data.confirmPassword, matchesPassword);
export type SignUpInput = z.infer<typeof signUpSchema>;

export const signUpCodeSchema = z.object({ code: z.string().length(6, "Enter the 6-digit code.") });
export type SignUpCodeInput = z.infer<typeof signUpCodeSchema>;
