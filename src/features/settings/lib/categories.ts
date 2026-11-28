import {
  Building2,
  KeyRound,
  Palette,
  Printer,
  ReceiptText,
  ScrollText,
  Settings2,
  Store,
  Truck,
  UserRound,
  type LucideIcon,
} from "lucide-react";

/**
 * The Settings modal's categories (#128), in the order the left panel lists
 * them. Account, Business and This device are for everyone (Business shows
 * each role what it may do); Store is admins only.
 * `form`: saved with Discard / Save in the modal's footer (the others save as
 * you change them, or have their own buttons).
 */
export const SETTINGS_GROUPS = [
  { id: "account", label: "Account" },
  { id: "business", label: "Business" },
  { id: "device", label: "This device" },
  { id: "store", label: "Store" },
] as const;

export type SettingsGroup = (typeof SETTINGS_GROUPS)[number]["id"];

export type SettingsCategoryInfo = {
  id: string;
  label: string;
  description: string;
  group: SettingsGroup;
  icon: LucideIcon;
  adminOnly?: boolean;
  form?: boolean;
};

export const SETTINGS_CATEGORIES = [
  {
    id: "profile",
    label: "Profile",
    description: "Who you are on this POS.",
    group: "account",
    icon: UserRound,
  },
  {
    id: "security",
    label: "Security",
    description: "Your password, and signing out of every device.",
    group: "account",
    icon: KeyRound,
  },
  {
    id: "business",
    label: "Business",
    description: "The business you're working in: its name, your role, and handing it over, leaving or deleting it.",
    group: "business",
    icon: Building2,
  },
  {
    id: "appearance",
    label: "Appearance",
    description: "How the app looks on this device.",
    group: "device",
    icon: Palette,
  },
  {
    id: "printer",
    label: "Printer & Register",
    description: "This device's receipt printer and how the Register behaves on it.",
    group: "device",
    icon: Printer,
  },
  {
    id: "store",
    label: "Store details",
    description: "Who the store is, at the top of every receipt.",
    group: "store",
    icon: Store,
    adminOnly: true,
    form: true,
  },
  {
    id: "receipt",
    label: "Receipt",
    description: "Extra lines under the store's details, and the message at the bottom.",
    group: "store",
    icon: ReceiptText,
    adminOnly: true,
    form: true,
  },
  {
    id: "bir",
    label: "BIR registration",
    description: "The details your BIR registration says invoices must show.",
    group: "store",
    icon: ScrollText,
    adminOnly: true,
    form: true,
  },
  {
    id: "store-setup",
    label: "Store setup",
    description: "How the store sells. Each switch saves as you flip it.",
    group: "store",
    icon: Settings2,
    adminOnly: true,
  },
  {
    id: "purchasing",
    label: "Purchasing & inventory",
    description: "Where new orders, deliveries, items and returns start.",
    group: "store",
    icon: Truck,
    adminOnly: true,
    form: true,
  },
] as const satisfies readonly SettingsCategoryInfo[];

export type SettingsCategory = (typeof SETTINGS_CATEGORIES)[number]["id"];

/** The query parameter that opens Settings over the current page: `?settings=receipt`. */
export const SETTINGS_PARAM = "settings";

/** `?settings=menu`: open on the category list (phones), or the last category used. */
export const SETTINGS_MENU = "menu";

export const categoryInfo = (id: SettingsCategory): SettingsCategoryInfo =>
  SETTINGS_CATEGORIES.find((c) => c.id === id)!;

export const isSettingsCategory = (value: string | null): value is SettingsCategory =>
  SETTINGS_CATEGORIES.some((c) => c.id === value);

/** The categories this person may open. */
export const categoriesFor = (isAdmin: boolean): readonly SettingsCategoryInfo[] =>
  SETTINGS_CATEGORIES.filter((c) => isAdmin || !("adminOnly" in c && c.adminOnly));

/** The old Settings page's `?tab=` values, for links and bookmarks made before the modal. */
export const LEGACY_TABS: Record<string, SettingsCategory> = {
  store: "store",
  receipt: "receipt",
  bir: "bir",
  setup: "store-setup",
  device: "printer",
};
