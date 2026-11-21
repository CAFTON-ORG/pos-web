# pos-web

Web app for Cafton POS. Next.js 16 (App Router) + TanStack Query + shadcn/ui (Base UI) + React Hook Form + Zod + Tailwind v4. Same architecture as aklibro-web.

## Getting started

Run [pos-api](../pos-api) first (it listens on port 3000), then:

```bash
cp .env.example .env.local   # set NEXT_PUBLIC_GOOGLE_CLIENT_ID for Google sign-in
pnpm install
pnpm dev                     # http://localhost:3001
```

## Docker image (production)

Production runs the `Dockerfile` (Render, Docker runtime). It builds with `output: "standalone"` and the runtime stage keeps only `.next/standalone` (a minimal `server.js` with the files it needs), `.next/static` and `public`, running as the `node` user on `PORT` (10000 by default).

- **Build time:** `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is inlined into the browser bundle, so pass it as a build arg (Render passes the service's env vars as build args). Changing it needs a rebuild, not a restart. `.env*` files never enter the image.
- **Runtime:** `API_ORIGIN`, the pos-api origin the `/api/*` proxy forwards to. On Render, use pos-api's private-network address.
- `GET /healthz` returns `200 {"status":"ok"}` without calling pos-api, so an API outage doesn't fail the web app's health check. `/api/health` checks the API through the proxy.

Build it and run it against a local pos-api (from the container, the host is `host.docker.internal`):

```bash
docker build --build-arg NEXT_PUBLIC_GOOGLE_CLIENT_ID=<client id> -t pos-web .
docker run --rm -p 3001:10000 -e API_ORIGIN=http://host.docker.internal:3000 pos-web   # http://localhost:3001
```

## How it fits together

- **API proxy.** The browser only calls this app's own `/api/*` routes. [src/app/api/[...path]/route.ts](src/app/api/[...path]/route.ts) forwards them to `API_ORIGIN` on the same path and relays cookies, so the httpOnly refresh cookie is first-party and no CORS is involved.
- **Session.** The access token lives only in memory (TanStack Query key `session`). On load, `useSession` calls `/api/auth/refresh` to trade the cookie for a token. `apiClient` retries a 401 once after a refresh (see `lib/api/auth-bridge.ts`). Who you are comes from the `me` query (`/api/auth/me`).
- **Roles.** `ADMIN` and `EMPLOYEE`. The sidebar hides admin links and `useRequireRole` redirects away from admin pages, but pos-api is what enforces permissions.

## Structure

```
src/
  app/                 routes: (auth) guest pages, (dashboard) signed-in pages, api proxy
  components/ui/       shadcn components (Base UI): all UI is built from these (see AGENTS.md)
  components/shared/   app-wide building blocks (FloatingLabelInput, PageHeader, …)
  components/layout/   app sidebar (shadcn Sidebar), auth header
  constants/routes.ts  every in-app path
  features/<name>/     types, schemas (zod), services (API calls), hooks (TanStack Query), components
  lib/                 api client + proxy, query keys, utils, appearance (per-device look)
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

## UI and appearance

All UI comes from shadcn components in `src/components/ui`, styled only through the theme tokens in `src/app/globals.css`. Lint flags hand-rolled controls and raw colors; see [AGENTS.md](AGENTS.md) for the rule and its two exceptions.

Each device picks its own look in **Settings → This device → Appearance**, modelled on shadcn's theme customizer: style (Vega, Nova, Maia, Lyra, Mira, Luma, Sera, Rhea), base color, theme (primary) color, chart colors, heading and body fonts, text size, light/dark mode and sidebar side.

- `lib/appearance.ts` is the single source of truth: the options, defaults, how old saved values upgrade, and an inline script that sets them on `<html>` (`data-style`, `data-base`, `data-accent`, `data-chart`, `data-font-heading`, `data-font-body`, `data-text-size`) before the first paint. Mode stays with next-themes.
- `globals.css` turns those attributes into tokens. Every neutral token is built from the base color's gray scale (`--base-50`…`--base-950`); the theme sets `--primary`; the chart color sets `--chart-1`…`5`; a style sets `--radius`, `--spacing` (density), `--field`/`--field-border` (filled or outlined form fields) and card shadows.
- Preferences are saved per device in the browser (`cafton.appearance`); pos-api has no user preferences to sync to.
- Components only use tokens, so new pages follow the appearance with no extra code. Receipts keep their own font and sizes, and printing resets text size and density.
