"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { notificationsService } from "../services/notifications.service";
import type { NotificationCategory, NotificationFeed } from "../types";

export const notificationsKey = ["notifications"] as const;

/** How often the bell checks for new notifications while the app is open. */
const POLL_MS = 60_000;
const PAGE_SIZE = 30;

/**
 * The latest notifications in a category (or all), with the unread count the
 * bell shows. Polls once a minute, and on returning to the tab.
 */
export function useNotifications(category: NotificationCategory | undefined) {
  const { data: session } = useSession();
  return useQuery({
    queryKey: [...notificationsKey, category ?? "ALL"],
    queryFn: () => notificationsService.list(session!.accessToken, { category, pageSize: PAGE_SIZE }),
    enabled: !!session,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
    retry: false,
  });
}

/** Marks one read straight away in every cached tab, then confirms with the API. */
export function useMarkNotificationRead() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsService.markRead(session!.accessToken, id),
    onMutate: (id) => {
      queryClient.setQueriesData<NotificationFeed>({ queryKey: notificationsKey }, (feed) => {
        if (!feed) return feed;
        const target = feed.items.find((n) => n.id === id);
        if (!target || target.read) return feed;
        return {
          ...feed,
          unreadCount: Math.max(0, feed.unreadCount - 1),
          items: feed.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
        };
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}

export function useMarkAllNotificationsRead() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsService.markAllRead(session!.accessToken),
    onMutate: () => {
      queryClient.setQueriesData<NotificationFeed>({ queryKey: notificationsKey }, (feed) =>
        feed ? { ...feed, unreadCount: 0, items: feed.items.map((n) => ({ ...n, read: true })) } : feed,
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}
