"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { cn } from "@/lib/utils";

/** Where the account action goes, and what it says: Sign in, or Open dashboard once this browser has a session. */
function useAccountAction() {
  const { data: session } = useSession();
  return session
    ? { href: ROUTES.dashboard, label: "Open dashboard" }
    : { href: ROUTES.login, label: "Sign in" };
}

/**
 * The landing page's account button (#137, #147): **Sign in**, or **Open
 * dashboard** once this browser has a session. The parts that know about the
 * session are this and `SessionLink`, so the page itself renders on the
 * server and a signed-in visitor is never bounced through a redirect.
 *
 * There's no public sign-up yet (#145), so this is never "Get started".
 */
export function SessionCta({
  size = "default",
  variant = "default",
  arrow = true,
  className,
  onClick,
}: {
  size?: "default" | "lg";
  variant?: "default" | "outline" | "ghost";
  arrow?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  const { href, label } = useAccountAction();
  return (
    <Button
      size={size}
      variant={variant}
      nativeButton={false}
      render={<Link href={href} onClick={onClick} />}
      className={cn(size === "lg" && "h-11 px-5 text-base", className)}
    >
      {label}
      {arrow && <ArrowRight data-icon="inline-end" />}
    </Button>
  );
}

/** The same account action as a plain text link, for the footer. */
export function SessionLink({ className }: { className?: string }) {
  const { href, label } = useAccountAction();
  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}
