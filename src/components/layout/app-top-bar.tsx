"use client";

import { Fragment } from "react";
import { MapPin } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ModeSwitch } from "@/components/shared/mode-switch";
import { ROUTES } from "@/constants/routes";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { GlobalSearch } from "@/features/search/components/global-search";
import { SettingsButton } from "@/features/settings/components/settings-button";
import { useAppearanceValue } from "@/lib/appearance-store";
import { cn } from "@/lib/utils";
import { HeaderAccountMenu } from "./header-account-menu";
import { useActiveNav } from "./use-active-nav";

/** Pages that aren't in the sidebar, by path. */
const OTHER_PAGES: Record<string, string> = { [ROUTES.account]: "Account" };

/**
 * The global header across the top of the main content (never in the
 * sidebar), the same on every module. Left: where you are (the module group or
 * section, then the page, from the same nav config as the sidebar) and, with
 * several locations, which one this device works at. Right: search across the
 * app, notifications, light/dark (the same switch as the landing and sign-in
 * pages), settings and your account. On phones it also holds the button
 * that opens the sidebar drawer, on the sidebar's side.
 *
 * Sticky at `--app-header-height`; things that stick inside pages sit below it.
 */
export function AppTopBar() {
  const { trail, pathname } = useActiveNav();
  const sidebarSide = useAppearanceValue("sidebarSide");
  const { current, multiple } = useCurrentLocation();

  const crumbs = trail
    ? [trail.group?.label ?? (trail.section.id === "main" ? null : trail.section.label), trail.link.label]
    : [OTHER_PAGES[pathname] ?? null];
  const shown = crumbs.filter((c): c is string => !!c);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-(--app-header-height) shrink-0 items-center gap-2 border-b px-3 md:px-6",
        "bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75",
      )}
    >
      {/* Phones: the sidebar is a drawer, opened from here. */}
      <SidebarTrigger
        variant="ghost"
        size="icon-sm"
        aria-label="Open navigation"
        className={cn("md:hidden", sidebarSide === "right" ? "order-last" : "-ml-1")}
      />

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {shown.map((crumb, index) => {
              const last = index === shown.length - 1;
              return (
                <Fragment key={crumb}>
                  <BreadcrumbItem className={cn("min-w-0", !last && "hidden sm:inline-flex")}>
                    {last ? (
                      <BreadcrumbPage className="truncate font-medium">{crumb}</BreadcrumbPage>
                    ) : (
                      <span className="truncate">{crumb}</span>
                    )}
                  </BreadcrumbItem>
                  {!last && <BreadcrumbSeparator className="hidden sm:inline-flex" />}
                </Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
        {multiple && current && (
          <span className="hidden items-center gap-1 truncate text-xs text-muted-foreground lg:flex">
            <MapPin className="size-3.5 shrink-0" />
            {current.name}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <GlobalSearch />
        <NotificationBell />
        <ModeSwitch className="mx-1" />
        <SettingsButton />
        <HeaderAccountMenu />
      </div>
    </header>
  );
}
