import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Create your account · Cafton POS" };

/** `?email=` and `?business=` come from the landing page's sign-up form. */
export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { email, business } = await searchParams;
  return (
    <SignUpForm
      defaultEmail={typeof email === "string" ? email : ""}
      businessName={typeof business === "string" ? business : ""}
    />
  );
}
