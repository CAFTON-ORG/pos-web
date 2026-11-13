"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  CheckCheck,
  PackageX,
  PackageMinus,
  ReceiptText,
  Settings,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ROUTES } from "@/constants/routes";
import { timeAgo } from "@/features/employees/lib/format";
import { confirmLeave } from "@/lib/leave-guard";
import { cn } from "@/lib/utils";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "../hooks/use-notifications";
import { NOTIFICATION_TABS, type AppNotification, type NotificationCategory, type NotificationType } from "../types";

const ICONS: Record<NotificationType, LucideIcon> = {
  LOW_STOCK: PackageMinus,
  OUT_OF_STOCK: PackageX,
  SALE_REFUNDED: ReceiptText,
  SALE_VOIDED: ReceiptText,
  EMPLOYEE_JOINED: UserCheck,
  STORE_SETUP_CHANGED: Settings,
};

/** Where a notification takes you. */
function hrefOf(n: AppNotification): string | null {
  if (!n.entity) return null;
  switch (n.entity.type) {
    case "VARIANT":
      return `${ROUTES.inventory}?stock=${n.type === "OUT_OF_STOCK" ? "out" : "low"}`;
    case "SALE":
      return `${ROUTES.sales}?sale=${n.entity.id}`;
    case "USER":
      return `${ROUTES.employees}?employee=${n.entity.id}`;
    case "SETTINGS":
      // Settings opens over the page you're on (#128).
      return "?settings=store-setup";
  }
}

/**
 * The header's bell: a dot and count while anything is unread, and a panel of
 * the latest notifications by category. Opening one marks it read and goes to
 * what it's about; "Mark all as read" clears the lot. Checks for new ones once
 * a minute (see useNotifications).
 */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationCategory | "ALL">("ALL");
  // The count always comes from "All", whichever tab is open.
  const all = useNotifications(undefined);
  const shown = useNotifications(tab === "ALL" ? undefined : tab);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const unread = all.data?.unreadCount ?? 0;
  // "5 min ago" is measured from the last fetch, which polls every minute.
  const now = shown.dataUpdatedAt;

  function openNotification(n: AppNotification) {
    if (!n.read) markRead.mutate(n.id);
    const href = hrefOf(n);
    if (!href) return;
    const leave = { cancelled: false, preventDefault: () => (leave.cancelled = true) };
    confirmLeave(leave);
    if (leave.cancelled) return;
    setOpen(false);
    router.push(href);
  }

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label={label} className="relative" />} />
          }
        >
          <Bell />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>

      <PopoverContent align="end" className="flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-0 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <div className="flex flex-col">
            <span className="text-sm font-medium">Notifications</span>
            <span className="text-xs text-muted-foreground">
              {unread > 0 ? `${unread} unread` : "You're all caught up"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={unread === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck data-icon="inline-start" /> Mark all as read
          </Button>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as NotificationCategory | "ALL")}
          className="px-3 pt-3"
        >
          <TabsList className="w-full">
            {NOTIFICATION_TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="flex-1">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="max-h-[min(26rem,60svh)] overflow-y-auto p-2">
          {shown.isLoading ? (
            <div className="flex flex-col gap-2 p-2" aria-busy aria-label="Loading notifications">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : shown.isError ? (
            <p className="p-4 text-center text-sm text-muted-foreground">
              Couldn&apos;t load notifications. They&apos;ll try again shortly.
            </p>
          ) : !shown.data || shown.data.items.length === 0 ? (
            <Empty className="py-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BellOff />
                </EmptyMedia>
                <EmptyTitle>Nothing here</EmptyTitle>
                <EmptyDescription>
                  Stock alerts, refunds and voids, and changes to the store show up here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {shown.data.items.map((n) => {
                const Icon = ICONS[n.type];
                return (
                  <li key={n.id}>
                    <Button
                      variant="ghost"
                      onClick={() => openNotification(n)}
                      className="h-auto w-full items-start justify-start gap-3 rounded-xl px-2 py-2 text-left whitespace-normal"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted",
                          (n.type === "OUT_OF_STOCK" || n.type === "SALE_VOIDED") &&
                            "bg-destructive/10 text-destructive",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className={cn("text-sm", n.read ? "font-normal" : "font-medium")}>{n.title}</span>
                        {n.body && (
                          <span className="line-clamp-2 text-xs font-normal text-muted-foreground">{n.body}</span>
                        )}
                        <span className="text-xs font-normal text-muted-foreground">{timeAgo(n.createdAt, now)}</span>
                      </span>
                      {!n.read && <span aria-label="Unread" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
