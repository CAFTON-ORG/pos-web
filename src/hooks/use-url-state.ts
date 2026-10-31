"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedValue } from "./use-debounced-value";

type Patch = Record<string, string | number | null | undefined>;

/**
 * Page state kept in the query string, so refresh, Back and shared links keep
 * the view. Values equal to their default are left out of the URL. Filters
 * `replace` the entry (no history spam); pass `{ push: true }` for moves the
 * Back button should undo, like changing page or tab.
 *
 * Components using this read `useSearchParams`, so the page must render them
 * inside a <Suspense> boundary.
 */
export function useUrlState() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const get = useCallback((key: string) => searchParams.get(key), [searchParams]);

  const update = useCallback(
    (patch: Patch, { push = false } = {}) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      const query = next.toString();
      const href = query ? `${pathname}?${query}` : pathname;
      if (push) router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  return { get, update };
}

/** One of `allowed`, or `fallback` when the URL holds anything else. */
export function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** A positive whole page number from the URL, else 1. */
export function pageFrom(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

/**
 * A search box backed by a URL key: typing updates the box at once and the
 * URL after a pause (resetting `pageKey`); the URL changing on its own (Back,
 * a link) updates the box.
 */
export function useUrlSearch(key: string, pageKey: string) {
  const { get, update } = useUrlState();
  const fromUrl = get(key) ?? "";
  const [text, setText] = useState(fromUrl);
  const debounced = useDebouncedValue(text.trim());

  // Once typing pauses, put the text in the URL. Only when the typed text
  // changed — never because the URL did, or Back would be undone.
  const sent = useRef(debounced);
  useEffect(() => {
    if (debounced === sent.current) return;
    sent.current = debounced;
    if (debounced !== fromUrl) update({ [key]: debounced, [pageKey]: null });
  }, [debounced, fromUrl, update, key, pageKey]);

  // The URL moved without typing (Back, a link): show what it says.
  const [lastFromUrl, setLastFromUrl] = useState(fromUrl);
  if (fromUrl !== lastFromUrl) {
    setLastFromUrl(fromUrl);
    if (fromUrl !== debounced) setText(fromUrl);
  }

  return { text, setText, value: fromUrl };
}
