export type NotificationCategory = "STOCK" | "SALES" | "SYSTEM";

export type NotificationType =
  "LOW_STOCK" | "OUT_OF_STOCK" | "SALE_REFUNDED" | "SALE_VOIDED" | "EMPLOYEE_JOINED" | "STORE_SETUP_CHANGED";

/** `GET /api/notifications`: what this person may see, newest first, with their own read state. */
export type AppNotification = {
  id: string;
  category: NotificationCategory;
  type: NotificationType;
  title: string;
  body: string | null;
  /** What it's about, so the panel can open it. */
  entity: { type: "VARIANT" | "SALE" | "USER" | "SETTINGS"; id: string } | null;
  createdAt: string;
  read: boolean;
};

export type NotificationFeed = {
  items: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
};

export const NOTIFICATION_TABS: { value: NotificationCategory | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "STOCK", label: "Stock" },
  { value: "SALES", label: "Sales" },
  { value: "SYSTEM", label: "System" },
];
