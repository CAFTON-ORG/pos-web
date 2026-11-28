"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/lib/auth/query-keys";
import { setAuthRefresher } from "@/lib/api/auth-bridge";
import { setCurrentBusinessId } from "@/lib/current-business";
import { authService } from "../services/auth.service";
import type { Me } from "../types";

/** Wires `apiClient`'s 401-retry to the real refresh flow: swap the httpOnly
 * refresh cookie for a new access token and write it into the session cache so
 * every query picks it up. Render once, under `QueryProvider`.
 *
 * A refresh also fails when the account signs out everywhere — the session
 * becomes null and the dashboard layout sends them to sign-in. And it can land
 * in another business, or none: an admin removed them, or the business was
 * deleted. Then everything cached belonged to the old business and goes, and
 * the dashboard layout sends them on (to the picker, without a business). */
export function AuthRefreshBridge() {
  const queryClient = useQueryClient();

  useEffect(() => {
    setAuthRefresher(async () => {
      try {
        const result = await authService.refreshSession();
        const me = queryClient.getQueryData<Me>(authKeys.me);
        const businessId = result.user.business?.id ?? null;
        if (me && (me.business?.id ?? null) !== businessId) {
          queryClient.clear();
          setCurrentBusinessId(businessId);
        }
        queryClient.setQueryData(authKeys.session, { accessToken: result.accessToken });
        return result.accessToken;
      } catch {
        // Refresh cookie is gone/expired/revoked — the session is over.
        queryClient.setQueryData(authKeys.session, null);
        return null;
      }
    });
  }, [queryClient]);

  return null;
}
