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
  /** Catalog and stock. Everyone sees products; inventory needs a permission. */
  products: "/products",

  /** Admin only. */
  employees: "/employees",
  /** Admin only: store details for receipts, and how the store is set up. */
  settings: "/settings",
} as const;
