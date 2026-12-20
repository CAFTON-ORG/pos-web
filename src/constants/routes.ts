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
  /** The Terms of Service people agree to at sign-up. Public. */
  terms: "/terms",
  /** What's kept about people and on their device, and why. Public. */
  privacy: "/privacy",
  /** Write to Cafton: a form that emails the team. Public. */
  contact: "/contact",

  login: "/login",
  forgotPassword: "/forgot-password",
  /** Where an emailed invite link lands: `/accept-invite?token=…`. */
  acceptInvite: "/accept-invite",
  /** Create an account: email, a code, then a business. */
  signUp: "/sign-up",

  /** Pick one of your businesses, answer invitations, or create one. Signed-in, any business or none. */
  businesses: "/businesses",
  /** Create a business (a new account's first stop). */
  newBusiness: "/new-business",

  dashboard: "/dashboard",
  /** Old link: your account is in Settings now (`?settings=profile`); this redirects there. */
  account: "/account",
  /** The cashier screen: ring up sales. Everyone signed in. */
  register: "/register",
  /** Past sales and receipts. Employees see their own. */
  sales: "/sales",
  /** Admin only: returns (refunds) across sales, and processing new ones. */
  salesReturns: "/sales/returns",
  /** Needs REPORTS_VIEW (gross profit COST_VIEW too). */
  salesReports: "/sales/reports",
  /** The catalog: products, variants, prices. Everyone sees it; admins change it. */
  products: "/products",
  /** Product categories. */
  categories: "/categories",
  /** Admin only: the choices the register asks for on products (milk, extra shots). */
  modifiers: "/modifiers",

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
  /** The owner's consolidated reports across modules. Needs REPORTS_VIEW and COST_VIEW. */
  businessReports: "/reports",
  /** Old link: Settings is a modal now (`?settings=<category>` on any page); this redirects there. */
  settings: "/settings",
} as const;
