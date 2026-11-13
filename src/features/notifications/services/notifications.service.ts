import { apiClient } from "@/lib/api/client";
import { toQuery } from "@/lib/api/query";
import type { NotificationCategory, NotificationFeed } from "../types";

const BASE = "/api/notifications";

export const notificationsService = {
  list: (accessToken: string, params: { category?: NotificationCategory; unread?: boolean; pageSize?: number }) =>
    apiClient.get<NotificationFeed>(`${BASE}${toQuery(params)}`, { accessToken }),
  markRead: (accessToken: string, id: string) =>
    apiClient.post<{ unreadCount: number }>(`${BASE}/${id}/read`, undefined, { accessToken }),
  markAllRead: (accessToken: string) =>
    apiClient.post<{ marked: number; unreadCount: number }>(`${BASE}/read-all`, undefined, { accessToken }),
};
