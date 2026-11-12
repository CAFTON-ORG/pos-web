import type { NavAccess, NavGroup, NavLink, NavSection } from "@/constants/navigation";
import type { AuthUser } from "@/features/auth/types";

type Viewer = Pick<AuthUser, "role" | "permissions"> | undefined;

/** Whether this person should see an entry. Until `me` loads, only unrestricted entries show. */
export function canSee(access: NavAccess, me: Viewer) {
  if (access.roles && !(me && access.roles.includes(me.role))) return false;
  const needed = access.permission === undefined ? [] : [access.permission].flat();
  if (!needed.every((p) => me?.permissions.includes(p))) return false;
  return true;
}

/** The navigation as this person sees it: hidden entries dropped, then empty groups and sections. */
export function visibleNavigation(sections: NavSection[], me: Viewer): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      entries: section.entries
        .filter((entry) => canSee(entry, me))
        .map((entry) =>
          entry.kind === "group" ? { ...entry, items: entry.items.filter((item) => canSee(item, me)) } : entry,
        )
        .filter((entry) => entry.kind === "link" || entry.items.length > 0),
    }))
    .filter((section) => section.entries.length > 0);
}

export function allLinks(sections: NavSection[]): NavLink[] {
  return sections.flatMap((section) =>
    section.entries.flatMap((entry) => (entry.kind === "group" ? entry.items : [entry])),
  );
}

/**
 * The one link that stands for the current page, or null. A link matches when
 * the path is its path (or below it) and every query param it names has that
 * value; the most specific match wins, so `/inventory/movements` beats
 * `/inventory`, and a link with `?tab=x` beats the same path without it.
 */
export function findActiveHref(
  links: NavLink[],
  pathname: string,
  params: Pick<URLSearchParams, "get">,
): string | null {
  let best: { href: string; score: number } | null = null;
  for (const { href } of links) {
    const [path, query = ""] = href.split("?");
    if (pathname !== path && !pathname.startsWith(`${path}/`)) continue;
    const wanted = [...new URLSearchParams(query)];
    if (!wanted.every(([key, value]) => params.get(key) === value)) continue;
    const score = path.length * 10 + wanted.length;
    if (!best || score > best.score) best = { href, score };
  }
  return best?.href ?? null;
}

export const groupHolds = (group: NavGroup, href: string | null) =>
  href !== null && group.items.some((item) => item.href === href);

/** A page with where it sits: for search results and the breadcrumb. */
export type NavHit = { link: NavLink; group: NavGroup | null; section: NavSection };

export function allHits(sections: NavSection[]): NavHit[] {
  return sections.flatMap((section) =>
    section.entries.flatMap((entry): NavHit[] =>
      entry.kind === "group"
        ? entry.items.map((link) => ({ link, group: entry, section }))
        : [{ link: entry, group: null, section }],
    ),
  );
}

/** Where the current page sits in the nav, or null for a page that isn't in it. */
export function findTrail(sections: NavSection[], href: string | null): NavHit | null {
  return href === null ? null : (allHits(sections).find((hit) => hit.link.href === href) ?? null);
}

/**
 * Pages whose name, group or section contains every word typed, ignoring case:
 * "sales" finds both Sales pages, "stock adj" finds Stock Adjustments. Pages
 * whose own name matches come first.
 */
export function searchNav(sections: NavSection[], query: string): NavHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const haystack = (hit: NavHit) => `${hit.link.label} ${hit.group?.label ?? ""} ${hit.section.label}`.toLowerCase();
  const own = (hit: NavHit) => words.every((w) => hit.link.label.toLowerCase().includes(w));
  return allHits(sections)
    .filter((hit) => words.every((w) => haystack(hit).includes(w)))
    .sort((a, b) => Number(own(b)) - Number(own(a)));
}
