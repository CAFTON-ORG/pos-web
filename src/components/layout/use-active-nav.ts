"use client";

import { useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NAVIGATION } from "@/constants/navigation";
import { useMe } from "@/features/auth/hooks/use-me";
import { allLinks, findActiveHref, findTrail, visibleNavigation } from "./nav-model";

/**
 * The navigation as this person sees it, and where the current page sits in
 * it. Shared by the sidebar and the top bar's breadcrumb, so they always agree.
 * Reads the URL's query (tabbed pages), so render it inside <Suspense>.
 */
export function useActiveNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: me } = useMe();

  const sections = useMemo(() => visibleNavigation(NAVIGATION, me), [me]);
  const activeHref = findActiveHref(allLinks(sections), pathname, searchParams);
  return { sections, activeHref, trail: findTrail(sections, activeHref), pathname };
}
