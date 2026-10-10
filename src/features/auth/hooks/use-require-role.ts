"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { useMe } from "./use-me";
import type { Role } from "../types";

/** Sends anyone without one of `roles` back to the dashboard. For pages under
 * the (dashboard) layout, which has already made sure someone is signed in.
 * The API enforces roles regardless; this just avoids showing a page whose
 * every request would come back 403. */
export function useRequireRole(...roles: Role[]) {
  const router = useRouter();
  const { data: me, isLoading } = useMe();
  const allowed = !!me && roles.includes(me.role);

  useEffect(() => {
    if (!isLoading && me && !allowed) router.replace(ROUTES.dashboard);
  }, [isLoading, me, allowed, router]);

  return { allowed, isLoading };
}
