/**
 * Lets the non-React `apiClient` recover from an expired access token: on a
 * 401 it asks for a fresh one and retries once. `AuthRefreshBridge` (rendered
 * under `QueryProvider`) supplies the actual refresh implementation.
 */
type Refresher = () => Promise<string | null>;

let refresher: Refresher | null = null;
let inFlight: Promise<string | null> | null = null;

export function setAuthRefresher(fn: Refresher) {
  refresher = fn;
}

/** A fresh access token, or `null` if the session can't be refreshed.
 * Concurrent callers share a single refresh request. */
export function refreshAccessToken(): Promise<string | null> {
  if (!refresher) return Promise.resolve(null);
  if (!inFlight) {
    inFlight = refresher().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}
