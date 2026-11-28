import type { BusinessRef, MembershipRole } from "@/features/auth/types";

/** One of the signed-in person's businesses (`GET /api/businesses`). */
export type MyBusiness = BusinessRef & {
  membershipId: string;
  role: MembershipRole;
  lastActiveAt: string | null;
};

/** A business waiting for the person's answer (`GET /api/me/invitations`). */
export type Invitation = {
  membershipId: string;
  role: MembershipRole;
  invitedAt: string;
  business: BusinessRef;
};

/** What kind of business a new one is, for its sample categories. */
export type BusinessKind = "CAFE" | "RETAIL" | "OTHER";

export const BUSINESS_KINDS: { value: BusinessKind; label: string; description: string }[] = [
  { value: "CAFE", label: "Café or food", description: "Coffee, tea, pastries, sandwiches, cold drinks." },
  { value: "RETAIL", label: "Store", description: "Beverages, grocery, snacks, household and more." },
  { value: "OTHER", label: "Something else", description: "One general category to start." },
];

/** `POST /api/businesses`. Only the name is needed; everything else can be filled in later in Settings. */
export type NewBusinessInput = {
  name: string;
  timezone?: string;
  locationName?: string;
  address?: string | null;
  phone?: string | null;
  tin?: string | null;
  vatRegistered?: boolean;
  sampleCategories?: BusinessKind;
};

/** `PATCH /api/businesses/current`. */
export type BusinessUpdate = { id: string; name: string; slug: string; timezone: string };
