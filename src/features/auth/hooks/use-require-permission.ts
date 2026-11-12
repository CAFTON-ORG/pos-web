"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { useMe } from "./use-me";
import type { Permission } from "../types";

/**
 * Sends anyone without every one of `permissions` back to the dashboard (an
 * admin has them all). Like useRequireRole: the API enforces it regardless;
 * this avoids showing a page whose every request would come back 403.
 */
export function useRequirePermission(...permissions: Permission[]) {
  const router = useRouter();
  const { data: me, isLoading } = useMe();
  const allowed = !!me && permissions.every((p) => me.permissions.includes(p));

  useEffect(() => {
    if (!isLoading && me && !allowed) router.replace(ROUTES.dashboard);
  }, [isLoading, me, allowed, router]);

  return { allowed, isLoading };
}
