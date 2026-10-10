import type { Metadata } from "next";
import { AcceptInviteForm } from "@/features/auth/components/accept-invite-form";

export const metadata: Metadata = { title: "Set up your account · Cafton POS" };

export default async function AcceptInvitePage({ searchParams }: PageProps<"/accept-invite">) {
  const { token } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold">Set up your account</h1>
        <p className="text-sm text-muted-foreground">Choose a password to finish joining Cafton POS.</p>
      </div>
      <AcceptInviteForm token={typeof token === "string" ? token : null} />
    </div>
  );
}
