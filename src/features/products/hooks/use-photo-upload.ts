"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/features/auth/hooks/use-session";
import { preparePhoto } from "../lib/image";
import { productPhotoService } from "../services/product-photo.service";

/**
 * Shrinks a picked photo, gets an upload URL from pos-api and sends the file
 * to storage, reporting progress. Resolves with the File id to save the product
 * with. Starting a new upload, `cancel()` or unmounting aborts the one running.
 *
 * The store logo goes the same way, with its own preparation and upload URL.
 */
export function usePhotoUpload({
  prepare = preparePhoto,
  path,
}: {
  prepare?: (file: File) => Promise<Blob>;
  path?: Parameters<typeof productPhotoService.presign>[2];
} = {}) {
  const { data: session } = useSession();
  // null while idle; 0–100 while uploading.
  const [progress, setProgress] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setProgress(null);
  }, []);

  useEffect(() => cancel, [cancel]);

  const upload = useCallback(
    async (file: File): Promise<string> => {
      cancel();
      const current = new AbortController();
      controller.current = current;
      setProgress(0);

      try {
        const photo = await prepare(file);
        const { uploadUrl, fileId } = await productPhotoService.presign(
          session!.accessToken,
          { contentType: photo.type, size: photo.size },
          path,
        );
        current.signal.throwIfAborted();
        await productPhotoService.put(uploadUrl, photo, setProgress, current.signal);
        return fileId;
      } finally {
        if (controller.current === current) {
          controller.current = null;
          setProgress(null);
        }
      }
    },
    [cancel, session, prepare, path],
  );

  return { upload, cancel, progress, uploading: progress !== null };
}
