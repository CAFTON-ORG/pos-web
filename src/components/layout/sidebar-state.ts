/**
 * Whether the desktop sidebar starts expanded. The person's last choice wins:
 * shadcn's `SidebarProvider` writes it to the `sidebar_state` cookie each time
 * they collapse or expand it. Before they've chosen, wide screens (lg and up)
 * start expanded and tablets (md–lg) start on the icon rail, so the page gets
 * the room. Phones use the drawer, which ignores this.
 */
export function initialSidebarOpen(): boolean {
  if (typeof window === "undefined") return true;
  const saved = document.cookie.match(/(?:^|;\s*)sidebar_state=(true|false)(?:;|$)/)?.[1];
  if (saved) return saved === "true";
  return window.matchMedia("(min-width: 1024px)").matches;
}
