/**
 * The single source of truth for in-app page paths. Every `<Link href>`,
 * `router.push` / `router.replace`, and redirect goes through here — nothing
 * else should hardcode a route string.
 *
 * Static routes are plain strings; routes with a dynamic segment are builder
 * functions.
 */

export const ROUTES = {
  home: "/",

  login: "/login",
  forgotPassword: "/forgot-password",
  /** Where an emailed invite link lands: `/accept-invite?token=…`. */
  acceptInvite: "/accept-invite",

  dashboard: "/dashboard",
  /** Your own account: details, change password, sign out everywhere. */
  account: "/account",
  /** The cashier screen: ring up sales. Everyone signed in. */
  register: "/register",
  /** Past sales and receipts. Employees see their own. */
  sales: "/sales",
  /** The catalog: products, variants, prices. Everyone sees it; admins change it. */
  products: "/products",
  /** Product categories. */
  categories: "/categories",

  /** Storage / Inventory. All need INVENTORY_VIEW (transfers INVENTORY_TRANSFER, reports REPORTS_VIEW too). */
  inventory: "/inventory",
  inventoryMovements: "/inventory/movements",
  inventoryAdjustments: "/inventory/adjustments",
  inventoryTransfers: "/inventory/transfers",
  inventoryReports: "/inventory/reports",

  /**
   * Purchasing. Orders and receipts need PURCHASING_VIEW (changing them PURCHASING_MANAGE), returns
   * PURCHASING_MANAGE, invoices and payments SUPPLIER_PAYMENTS, reports REPORTS_VIEW too.
   */
  purchaseOrders: "/purchasing/orders",
  goodsReceipts: "/purchasing/receipts",
  supplierInvoices: "/purchasing/invoices",
  supplierPayments: "/purchasing/payments",
  purchaseReturns: "/purchasing/returns",
  purchaseReports: "/purchasing/reports",

  /** Admin only. */
  employees: "/employees",
  /** Who the store buys from. Needs PURCHASING_VIEW. */
  suppliers: "/suppliers",
  /** Who buys from the store. Needs CUSTOMERS_MANAGE. */
  customers: "/customers",
  /** Admin only: stores and warehouses. */
  locations: "/locations",
  /** Admin only: store details for receipts, and how the store is set up. */
  settings: "/settings",
} as const;
