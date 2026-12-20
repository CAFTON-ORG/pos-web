import type { Metadata } from "next";
import { connection } from "next/server";
import { TermsPage } from "@/features/landing/components/terms-page";

export const metadata: Metadata = {
  title: "Terms of Service · Cafton POS",
  description: "The rules for using Cafton POS, in plain language.",
};

/** Terms of Service, public. The contact address comes from PRIVACY_CONTACT_EMAIL when the page is served. */
export default async function Page() {
  await connection();
  const contactEmail = process.env.PRIVACY_CONTACT_EMAIL?.trim() || null;
  return <TermsPage contactEmail={contactEmail} />;
}
