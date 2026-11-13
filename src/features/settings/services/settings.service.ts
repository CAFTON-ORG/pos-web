import { apiClient } from "@/lib/api/client";
import type {
  StorePreferenceFields,
  StoreProfile,
  StoreProfileInput,
  StoreSettings,
  StoreSetup,
} from "@/features/products/types";

export const settingsService = {
  /**
   * Admin only. Saves just the fields sent (blank ones as none; a null
   * logoFileId removes the logo). With `expectedUpdatedAt`, a save made from an
   * outdated copy comes back 409.
   */
  updateStore: (accessToken: string, input: StoreProfileInput) =>
    apiClient.patch<StoreProfile>("/api/settings/store", input, { accessToken }),

  /** Admin only. Applies from the next sale; past sales keep their own. */
  updateSetup: (accessToken: string, input: Partial<StoreSetup>) =>
    apiClient.patch<Omit<StoreSettings, "store" | "preferences">>("/api/settings/setup", input, { accessToken }),

  /**
   * Admin only. The purchasing and inventory defaults; only new documents use
   * them. With `expectedUpdatedAt`, a save made from an outdated copy comes back 409.
   */
  updatePreferences: (
    accessToken: string,
    input: Partial<StorePreferenceFields> & { expectedUpdatedAt?: string | null },
  ) => apiClient.patch<StoreSettings["preferences"]>("/api/settings/preferences", input, { accessToken }),
};
