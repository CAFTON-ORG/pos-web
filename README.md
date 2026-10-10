# pos-web

Web app for Cafton POS. Next.js 16 (App Router) + TanStack Query + shadcn/ui (Base UI) + React Hook Form + Zod + Tailwind v4. Same architecture as aklibro-web.

## Getting started

Run [pos-api](../pos-api) first (it listens on port 3000), then:

```bash
cp .env.example .env.local   # set NEXT_PUBLIC_GOOGLE_CLIENT_ID for Google sign-in
pnpm install
pnpm dev                     # http://localhost:3001
```

## How it fits together

- **API proxy.** The browser only calls this app's own `/api/*` routes. [src/app/api/[...path]/route.ts](src/app/api/[...path]/route.ts) forwards them to `API_ORIGIN` on the same path and relays cookies, so the httpOnly refresh cookie is first-party and no CORS is involved.
- **Session.** The access token lives only in memory (TanStack Query key `session`). On load, `useSession` calls `/api/auth/refresh` to trade the cookie for a token. `apiClient` retries a 401 once after a refresh (see `lib/api/auth-bridge.ts`). Who you are comes from the `me` query (`/api/auth/me`).
- **Roles.** `ADMIN` and `EMPLOYEE`. The sidebar hides admin links and `useRequireRole` redirects away from admin pages, but pos-api is what enforces permissions.

## Structure

```
src/
  app/                 routes: (auth) guest pages, (dashboard) signed-in pages, api proxy
  components/ui/       shadcn components (Base UI)
  components/shared/   app-wide building blocks (FloatingLabelInput, PageHeader, …)
  components/layout/   sidebar, auth header
  constants/routes.ts  every in-app path
  features/<name>/     types, schemas (zod), services (API calls), hooks (TanStack Query), components
  lib/                 api client + proxy, query keys, utils
  providers/           theme, query client
```

## Pages

| Path | Who |
| --- | --- |
| `/login` | guests: password or Google |
| `/forgot-password` | guests: email code, then new password |
| `/accept-invite?token=…` | new employees from their invite email |
| `/dashboard` | everyone signed in (admins also see a staff summary) |
| `/account` | everyone signed in: change password, sign out everywhere |
| `/employees` | admins: add, edit role, resend invite, disable/enable, sign out |
