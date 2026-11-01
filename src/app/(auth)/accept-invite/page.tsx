import type { Metadata } from "next";
import { AcceptInviteForm } from "@/features/auth/components/accept-invite-form";

export const metadata: Metadata = { title: "Set up your account · Cafton POS" };

export default async function AcceptInvitePage({ searchParams }: PageProps<"/accept-invite">) {
  const { token } = await searchParams;

  return <AcceptInviteForm token={typeof token === "string" ? token : null} />;
}
