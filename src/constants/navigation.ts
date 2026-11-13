import {
  ArrowLeftRight,
  BadgeDollarSign,
  ChartColumn,
  ChartNoAxesCombined,
  ClipboardPen,
  ClipboardList,
  FileText,
  HandCoins,
  PackageCheck,
  Undo2,
  Forklift,
  Boxes,
  Contact,
  LayoutDashboard,
  ListPlus,
  RotateCcw,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Store,
  Tags,
  Truck,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { Permission, Role } from "@/features/auth/types";
import { ROUTES } from "./routes";

/**
 * The app's navigation: sections, then links or collapsible module groups.
 * The sidebar, its icon rail and the phone drawer all render from this.
 *
 * List a page here only once it exists. A module's page issue adds its own
 * entry, so the nav never has dead links or "coming soon" pages. A group with
 * nothing visible in it, and a section with nothing in it, disappear.
 *
 * `roles` and `permission` hide an entry from everyone else. Hiding is only
 * tidiness: pos-api is what enforces who can do what.
 */

export type NavAccess = {
  /** Only these roles see it. */
  roles?: Role[];
  /** Needs this permission (or every one listed). `/auth/me` sends the effective set, so admins have them all. */
  permission?: Permission | Permission[];
};

export type NavLink = NavAccess & {
  kind: "link";
  label: string;
  /** From `ROUTES`. May carry a query (`?tab=…`) for pages that switch content by tab. */
  href: string;
  icon: LucideIcon;
};

export type NavGroup = NavAccess & {
  kind: "group";
  /** Stable id: the key its open/closed state is remembered under. */
  id: string;
  label: string;
  icon: LucideIcon;
  /** Open on a device that hasn't chosen yet. A group also opens when it holds the current page. */
  defaultOpen?: boolean;
  items: NavLink[];
};

export type NavSection = { id: string; label: string; entries: (NavLink | NavGroup)[] };

const link = (label: string, href: string, icon: LucideIcon, access: NavAccess = {}): NavLink => ({
  kind: "link",
  label,
  href,
  icon,
  ...access,
});

export const NAVIGATION: NavSection[] = [
  {
    id: "main",
    label: "Main",
    entries: [link("Dashboard", ROUTES.dashboard, LayoutDashboard)],
  },
  {
    id: "operations",
    label: "Operations",
    entries: [
      {
        kind: "group",
        id: "sales",
        label: "Sales",
        icon: BadgeDollarSign,
        // Cashiers live in here: keep the Register one click away on a new device.
        defaultOpen: true,
        items: [
          link("Register", ROUTES.register, ShoppingCart),
          link("Sales Transactions", ROUTES.sales, ReceiptText),
          link("Sales Returns", ROUTES.salesReturns, RotateCcw, { roles: ["ADMIN"] }),
          link("Sales Reports", ROUTES.salesReports, ChartColumn, { permission: "REPORTS_VIEW" }),
        ],
      },
      {
        kind: "group",
        id: "purchasing",
        label: "Purchasing",
        icon: Truck,
        items: [
          link("Purchase Orders", ROUTES.purchaseOrders, ClipboardList, { permission: "PURCHASING_VIEW" }),
          link("Goods Received", ROUTES.goodsReceipts, PackageCheck, { permission: "PURCHASING_VIEW" }),
          link("Supplier Invoices", ROUTES.supplierInvoices, FileText, { permission: "SUPPLIER_PAYMENTS" }),
          link("Supplier Payments", ROUTES.supplierPayments, HandCoins, { permission: "SUPPLIER_PAYMENTS" }),
          link("Purchase Returns", ROUTES.purchaseReturns, Undo2, { permission: "PURCHASING_MANAGE" }),
          link("Purchase Reports", ROUTES.purchaseReports, ChartColumn, {
            permission: ["PURCHASING_VIEW", "REPORTS_VIEW"],
          }),
        ],
      },
      {
        kind: "group",
        id: "inventory",
        label: "Storage / Inventory",
        icon: Warehouse,
        items: [
          link("Inventory Overview", ROUTES.inventory, Boxes, { permission: "INVENTORY_VIEW" }),
          link("Products", ROUTES.products, Package),
          link("Categories", ROUTES.categories, Tags),
          link("Modifiers", ROUTES.modifiers, ListPlus, { roles: ["ADMIN"] }),
          link("Stock Movements", ROUTES.inventoryMovements, ArrowLeftRight, { permission: "INVENTORY_VIEW" }),
          link("Stock Adjustments", ROUTES.inventoryAdjustments, ClipboardPen, { permission: "INVENTORY_VIEW" }),
          link("Stock Transfers", ROUTES.inventoryTransfers, Forklift, { permission: "INVENTORY_TRANSFER" }),
          link("Inventory Reports", ROUTES.inventoryReports, ChartColumn, {
            permission: ["INVENTORY_VIEW", "REPORTS_VIEW"],
          }),
        ],
      },
    ],
  },
  {
    id: "management",
    label: "Management",
    entries: [
      link("Customers", ROUTES.customers, Contact, { permission: "CUSTOMERS_MANAGE" }),
      link("Suppliers", ROUTES.suppliers, Truck, { permission: "PURCHASING_VIEW" }),
      link("Employees & Users", ROUTES.employees, Users, { roles: ["ADMIN"] }),
      link("Stores / Warehouses", ROUTES.locations, Store, { roles: ["ADMIN"] }),
    ],
  },
  {
    id: "system",
    label: "Analytics & System",
    // Everyone: employees get this device's settings; the store's own are admin-only inside.
    entries: [
      link("Business Reports", ROUTES.businessReports, ChartNoAxesCombined, {
        permission: ["REPORTS_VIEW", "COST_VIEW"],
      }),
      link("Settings", ROUTES.settings, Settings),
    ],
  },
];
