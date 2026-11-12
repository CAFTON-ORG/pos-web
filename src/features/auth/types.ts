export type Role = "ADMIN" | "EMPLOYEE";
export type UserStatus = "INVITED" | "ACTIVE" | "DISABLED";
export type AuthProvider = "LOCAL" | "GOOGLE";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  EMPLOYEE: "Employee",
};

/** What an admin can grant an employee on top of their role. Admins have all of them. */
export type Permission =
  | "INVENTORY_VIEW"
  | "INVENTORY_RESTOCK"
  | "INVENTORY_ADJUST"
  | "INVENTORY_TRANSFER"
  | "COST_VIEW"
  | "PURCHASING_VIEW"
  | "PURCHASING_MANAGE"
  | "SUPPLIER_PAYMENTS"
  | "CUSTOMERS_MANAGE"
  | "REPORTS_VIEW";

/** The in-memory auth state. Never persisted — a hard reload re-derives it via
 * a silent `/auth/refresh` call using the httpOnly cookie (see use-session.ts).
 * Deliberately just the access token: who you are comes from the `me` query. */
export type Session = { accessToken: string } | null;

/** The user summary every token-issuing endpoint returns alongside the token. */
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  /** Effective: every permission for an admin, what was granted for an employee. */
  permissions: Permission[];
};

/** What every token-issuing endpoint (login, google, refresh, invite accept,
 * password reset/change) resolves with. The refresh token never appears here —
 * it only travels in the httpOnly cookie. */
export type AuthResult = {
  accessToken: string;
  user: AuthUser;
};

/** `GET /api/auth/me` — the signed-in user. */
export type Me = AuthUser & {
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** How this account can sign in. No `LOCAL` means Google only — no password yet. */
  providers: AuthProvider[];
};
