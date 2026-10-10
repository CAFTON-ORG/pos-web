// Shared TanStack Query keys for auth state. `session` holds the in-memory
// access token (see features/auth/hooks/use-session.ts); `me` depends on it,
// so every auth mutation that changes the session invalidates both.
export const authKeys = {
  session: ["session"] as const,
  me: ["me"] as const,
};
