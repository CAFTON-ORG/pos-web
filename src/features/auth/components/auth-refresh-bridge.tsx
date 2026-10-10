"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/lib/auth/query-keys";
import { setAuthRefresher } from "@/lib/api/auth-bridge";
import { authService } from "../services/auth.service";

/** Wires `apiClient`'s 401-retry to the real refresh flow: swap the httpOnly
 * refresh cookie for a new access token and write it into the session cache so
 * every query picks it up. Render once, under `QueryProvider`.
 *
 * A refresh also fails when an admin disables the account or signs it out —
 * the session becomes null and the dashboard layout sends them to sign-in. */
export function AuthRefreshBridge() {
  const queryClient = useQueryClient();

  useEffect(() => {
    setAuthRefresher(async () => {
      try {
        const accessToken = await authService.refresh();
        queryClient.setQueryData(authKeys.session, { accessToken });
        return accessToken;
      } catch {
        // Refresh cookie is gone/expired/revoked — the session is over.
        queryClient.setQueryData(authKeys.session, null);
        return null;
      }
    });
  }, [queryClient]);

  return null;
}
