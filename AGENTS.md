<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UI: shadcn/ui only

Every piece of UI is built from `src/components/ui` (shadcn, style `base-rhea` on Base UI), so it looks the same everywhere and follows the device's appearance (Settings → This device: style, base color, theme, chart color, heading and body fonts, text size, mode, sidebar side).

- **Add components with the CLI:** `pnpm dlx shadcn@latest add <name>`. Don't let it overwrite existing files (answer "no"), and check what it adds. The registry currently rewrites `cn` to import from an npm package `cn`, so point it back at `@/lib/utils` and drop that dependency from `package.json`.
- **No hand-rolled controls:** use `Button`, `Select`, `Textarea`, `Collapsible`, `Kbd`, `Separator`, `Dialog`, `Table`, `Item`, `RadioGroup` and the rest. To make a component render as another element, pass it with `render` (e.g. `<Item render={<button type="button" />}>`).
- **Colors and type come from tokens:** use `bg-primary`, `text-muted-foreground`, `text-destructive`, `text-success`, `text-warning`, `border`, `bg-field`, `font-heading`, and so on. Don't hard-code colors (`text-amber-600`, `bg-[#…]`) or font families. New tokens go in `src/app/globals.css`, for light and dark, built from the base scale (`--base-*`) where they're neutral.
- **Appearance is global:** the settings in `lib/appearance.ts` (style, base color, theme, chart color, fonts, text size) all work through those tokens, so never add per-page theme code. Headings (`h1`–`h6`) get the heading font automatically; charts use `var(--chart-1)`…`var(--chart-5)`. Form fields at rest use `border-field-border bg-field` so styles can switch between filled and outlined.
- **Lint enforces both:** `eslint.config.mjs` flags raw `<button>`, `<select>`, `<details>`, `<kbd>` (and similar) and raw colors outside `components/ui`.
- **Exceptions:**
  - The receipt (`features/receipts/components/receipt.tsx`) mirrors white thermal paper: fixed black-on-white, monospace, and px/mm sizes.
  - Avatars use fixed identity colors (`components/shared/person-avatar.tsx`).
  - Both are marked with lint-disable comments that give the reason.
