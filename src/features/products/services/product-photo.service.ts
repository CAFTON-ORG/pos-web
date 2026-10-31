import { apiClient } from "@/lib/api/client";

/** From pos-api: where to PUT the file, and the File id to save the product with. */
export type PhotoUpload = { fileId: string; uploadUrl: string; publicUrl: string | null; expiresIn: number };

export class PhotoUploadError extends Error {}

export const productPhotoService = {
  /**
   * Admin only. The URL accepts exactly this type and size for a few minutes.
   * `path` picks what the image is for: a product photo, or the store logo.
   */
  presign: (
    accessToken: string,
    input: { contentType: string; size: number },
    path: "/api/uploads/product-image" | "/api/uploads/store-logo" = "/api/uploads/product-image",
  ) => apiClient.post<PhotoUpload>(path, input, { accessToken }),

  /**
   * Sends the file straight to storage (R2), not through this app's /api
   * proxy. XMLHttpRequest because fetch can't report upload progress.
   */
  put(uploadUrl: string, file: Blob, onProgress: (percent: number) => void, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl);
      // Must match the type the URL was signed for.
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(new PhotoUploadError("The photo couldn't be uploaded. Please try again."));
      xhr.onerror = () => reject(new PhotoUploadError("The photo couldn't be uploaded. Check your connection."));
      xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
      xhr.send(file);
    });
  },
};
