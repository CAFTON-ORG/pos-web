"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { useSession } from "./use-session";

/**
 * Redirects an already-signed-in visitor away from a guest-only page (login,
 * forgot-password, accept-invite) to the dashboard.
 *
 * A successful sign-in also makes `session` truthy the moment the request
 * resolves — before the form's own `router.push` has actually navigated away.
 * Pass `suppress: true` while that form-initiated redirect is in flight so
 * this hook doesn't fire a second one in the meantime.
 */
export function useRequireGuest(suppress = false) {
  const router = useRouter();
  const { data: session, isLoading } = useSession();

  useEffect(() => {
    if (suppress || isLoading || !session) return;
    router.replace(ROUTES.dashboard);
  }, [suppress, isLoading, session, router]);
}
