"use client";

import { useQuery } from "@tanstack/react-query";
import { authKeys } from "@/lib/auth/query-keys";
import { authService } from "../services/auth.service";
import { useSession } from "./use-session";

/** The signed-in user — name, role and status. The source of truth for what
 * the UI shows; the API still enforces every permission on its own. */
export function useMe() {
  const { data: session } = useSession();

  return useQuery({
    queryKey: authKeys.me,
    queryFn: () => authService.me(session!.accessToken),
    enabled: !!session,
  });
}
