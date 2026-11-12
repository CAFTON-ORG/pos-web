/** `?a=1&b=x` from params, leaving out empty values and page 1 (the API's default). */
export function toQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (key === "page" && value === 1) continue;
    qs.set(key, String(value));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** One page of a list endpoint: `{ items, total, page, pageSize }`. */
export type ListResult<T> = { items: T[]; total: number; page: number; pageSize: number };
