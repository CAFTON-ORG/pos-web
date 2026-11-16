"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { cn } from "@/lib/utils";

/**
 * The landing page's main button (#137): **Sign in**, or **Open dashboard**
 * once this browser has a session. It's the only part of the header that
 * knows about the session, so the page itself renders on the server and a
 * signed-in visitor is never bounced through a redirect.
 */
export function SessionCta({
  size = "default",
  variant = "default",
  className,
}: {
  size?: "default" | "lg";
  variant?: "default" | "outline";
  className?: string;
}) {
  const { data: session } = useSession();
  const signedIn = !!session;
  return (
    <Button
      size={size}
      variant={variant}
      nativeButton={false}
      render={<Link href={signedIn ? ROUTES.dashboard : ROUTES.login} />}
      className={cn(size === "lg" && "h-11 px-5 text-base", className)}
    >
      {signedIn ? "Open dashboard" : "Sign in"}
      <ArrowRight data-icon="inline-end" />
    </Button>
  );
}
