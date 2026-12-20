import type { Metadata } from "next";
import { connection } from "next/server";
import { ContactPage } from "@/features/landing/components/contact-page";

export const metadata: Metadata = {
  title: "Contact us · Cafton POS",
  description: "Send Cafton a message: questions, help with the app, or a request about your data.",
};

/** Contact, public. The address shown comes from PRIVACY_CONTACT_EMAIL when the page is served. */
export default async function Page() {
  await connection();
  const contactEmail = process.env.PRIVACY_CONTACT_EMAIL?.trim() || null;
  return <ContactPage contactEmail={contactEmail} />;
}
