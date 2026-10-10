"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/lib/auth/query-keys";
import { authService } from "../services/auth.service";
import type { Session } from "../types";

async function bootstrapSession(): Promise<Session> {
  try {
    const accessToken = await authService.refresh();
    return { accessToken };
  } catch {
    // No valid refresh cookie — the visitor simply isn't signed in.
    return null;
  }
}

/** The current auth session. On first mount (e.g. after a hard reload), this
 * silently calls `/auth/refresh` to trade the httpOnly cookie for a fresh
 * access token — nothing is ever read from client-side storage. */
export function useSession() {
  return useQuery({
    queryKey: authKeys.session,
    queryFn: bootstrapSession,
    staleTime: Infinity,
    retry: false,
  });
}

/** Called by every mutation that establishes or ends a session. */
export function useSetSession() {
  const queryClient = useQueryClient();
  return (session: Session) => queryClient.setQueryData(authKeys.session, session);
}
