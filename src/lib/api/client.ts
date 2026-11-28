import { refreshAccessToken } from "./auth-bridge";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  accessToken?: string | null;
  signal?: AbortSignal;
};

async function request<T>(
  path: string,
  method: string,
  body: unknown,
  options: RequestOptions = {},
  retrying = false,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (options.accessToken) headers["Authorization"] = `Bearer ${options.accessToken}`;

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: options.signal,
  });

  // The access token lives ~15 min and isn't proactively refreshed. If a
  // request that carried one comes back 401, the token has almost certainly
  // expired — trade the refresh cookie for a new one and retry once.
  if (res.status === 401 && options.accessToken && !retrying) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      return request<T>(path, method, body, { ...options, accessToken: freshToken }, true);
    }
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = typeof data?.message === "string" ? data.message : "Something went wrong. Please try again.";
    throw new ApiError(res.status, message);
  }

  return data?.message as T;
}

// All paths are this app's own /api/* proxy routes (see src/app/api/[...path]),
// same-origin — fetch sends cookies automatically, no `credentials` needed.
export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, "GET", undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, "POST", body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, "PATCH", body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, "PUT", body, options),
  /** `body` for the few deletes that need one (confirming a business's name). */
  delete: <T>(path: string, options?: RequestOptions, body?: unknown) => request<T>(path, "DELETE", body, options),
};
