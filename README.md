# pos-web

Web app for Cafton POS. Next.js 16 (App Router) + TanStack Query + shadcn/ui (Base UI) + React Hook Form + Zod + Tailwind v4. Same architecture as aklibro-web.

## Getting started

Run [pos-api](../pos-api) first (it listens on port 3000), then:

```bash
cp .env.example .env.local   # set NEXT_PUBLIC_GOOGLE_CLIENT_ID for Google sign-in
pnpm install
pnpm dev                     # http://localhost:3001
```

## Production (Vercel)

Production runs on Vercel through its GitHub integration: every push to `main` builds a production deployment, and every other branch or PR gets a preview. Vercel holds a production deployment off the custom domain until CI's "Lint and type-check" job passes (Settings → Build and Deployment → Deployment Checks).

Vercel project settings: framework Next.js, root directory `./`, default build, install and output settings (pnpm comes from `packageManager`), Node.js 24 (from `engines`). Set the function region close to pos-api.

Production environment variables live in GitHub (Settings → Environments → `production`), like pos-api's. After changing one, run **Actions → Production → Run workflow**: it copies them to Vercel's Production environment and redeploys `main` (see the comments in `.github/workflows/production.yml` for the setup). Preview values are set in Vercel directly.

The variables:

- `API_ORIGIN`: the pos-api origin the `/api/*` proxy forwards to, with no trailing slash (production: `https://pos.api.cafton.com`). Read on the server only.
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: inlined into the browser bundle at build time, so changing it needs a redeploy. Each domain that shows Google sign-in must be an authorized JavaScript origin on that OAuth client.
- `PRIVACY_CONTACT_EMAIL`: optional, see `.env.example`.

`GET /healthz` returns `200 {"status":"ok"}` without calling pos-api. `/api/health` checks the API through the proxy.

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
