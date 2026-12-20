import type { Metadata } from "next";
import { connection } from "next/server";
import { PrivacyPage } from "@/features/landing/components/privacy-page";

export const metadata: Metadata = {
  title: "Privacy & cookies · Cafton POS",
  description: "What Cafton POS keeps about you and on your device, why, and how to have it removed.",
};

/**
 * Privacy & cookies, public. The contact address comes from
 * PRIVACY_CONTACT_EMAIL when the page is served (not when it's built), so it
 * can change without a new build.
 */
export default async function Page() {
  await connection();
  const contactEmail = process.env.PRIVACY_CONTACT_EMAIL?.trim() || null;
  return <PrivacyPage contactEmail={contactEmail} />;
}
