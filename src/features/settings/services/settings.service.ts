import { apiClient } from "@/lib/api/client";
import type { StoreProfile } from "@/features/products/types";

export const settingsService = {
  /** Admin only. Blank optional fields are saved as none. */
  updateStore: (accessToken: string, input: StoreProfile) =>
    apiClient.patch<StoreProfile>("/api/settings/store", input, { accessToken }),
};
