/** For access checks: the owner counts as ADMIN. */
export type Role = "ADMIN" | "EMPLOYEE";
/** Someone's actual role in a business: exactly one OWNER each. */
export type MembershipRole = "OWNER" | "ADMIN" | "EMPLOYEE";
/** A person's status in a business. REMOVED: a former member (left or removed). */
export type UserStatus = "INVITED" | "ACTIVE" | "DISABLED" | "REMOVED";
export type AuthProvider = "LOCAL" | "GOOGLE";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  EMPLOYEE: "Employee",
};

export const MEMBERSHIP_ROLE_LABELS: Record<MembershipRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  EMPLOYEE: "Employee",
};

/** The business a session works in. */
export type BusinessRef = { id: string; name: string; slug: string; timezone: string };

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

/**
 * The user summary every token-issuing endpoint returns alongside the token,
 * in the business the session works in. Without a business yet (a new
 * account), `business` and `membershipRole` are null and only the account
 * and business pages work.
 */
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  membershipRole: MembershipRole | null;
  /** Effective: every permission for an admin, what was granted for an employee. */
  permissions: Permission[];
  business: BusinessRef | null;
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
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** How this account can sign in. No `LOCAL` means Google only — no password yet. */
  providers: AuthProvider[];
};
