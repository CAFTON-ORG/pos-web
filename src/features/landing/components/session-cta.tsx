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
 * The page's main action is Get started (GetStartedCta), next to it.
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

/**
 * The page's main action (pos-web#177): **Get started**, to create an account
 * and a business. A visitor who's already signed in is sent on to their
 * dashboard by the sign-up page itself.
 */
export function GetStartedCta({
  size = "default",
  variant = "default",
  arrow = true,
  label = "Get started",
  className,
  onClick,
}: {
  size?: "default" | "lg";
  variant?: "default" | "secondary" | "outline";
  arrow?: boolean;
  /** Its words, where the sentence around it asks for others ("Start selling"). */
  label?: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <Button
      size={size}
      variant={variant}
      nativeButton={false}
      render={<Link href={ROUTES.signUp} onClick={onClick} />}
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
