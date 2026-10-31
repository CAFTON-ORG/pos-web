import { apiClient } from "@/lib/api/client";
import type { StoreProfile, StoreProfileInput } from "@/features/products/types";

export const settingsService = {
  /** Admin only. Blank optional fields are saved as none; a null logoFileId removes the logo. */
  updateStore: (accessToken: string, input: StoreProfileInput) =>
    apiClient.patch<StoreProfile>("/api/settings/store", input, { accessToken }),
};
