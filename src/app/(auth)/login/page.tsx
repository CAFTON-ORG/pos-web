import type { Metadata } from "next";
import { AuthPageHeader } from "@/features/auth/components/auth-page-header";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in · Cafton POS" };

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-8">
      <AuthPageHeader title="Welcome back" description="Sign in to Cafton POS to start your shift." />
      <LoginForm />
    </div>
  );
}
