"use client";

import { Fragment, useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import type { NavGroup, NavLink } from "@/constants/navigation";
import { confirmLeave } from "@/lib/leave-guard";
import { DURATION, EASE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { groupHolds, searchNav, type NavHit } from "./nav-model";
import { useActiveNav } from "./use-active-nav";

/** The search results list, which the sidebar's search box controls (aria-controls). */
export const SEARCH_RESULTS_ID = "sidebar-search-results";
import { useNavGroups } from "./use-nav-groups";
import { useTooltipSide } from "./use-tooltip-side";

/**
 * The app's pages as labelled sections, from `constants/navigation.ts`. Module
 * groups (Sales, Purchasing, Storage / Inventory) collapse; on the icon rail a
 * group is one icon that opens its pages in a flyout menu.
 *
 * One shared highlight (a `layoutId`) marks "you are here" and slides between
 * places: onto the page's link, or onto its group when that group is closed or
 * on the rail. The buttons' own active fill is off so it never doubles up.
 */
export function NavSections({ query = "" }: { query?: string }) {
  const { sections, activeHref } = useActiveNav();
  const { state, isMobile } = useSidebar();
  const rail = state === "collapsed" && !isMobile;

  const activeGroup =
    sections
      .flatMap((section) => section.entries)
      .find((entry): entry is NavGroup => entry.kind === "group" && groupHolds(entry, activeHref))?.id ?? null;
  const groups = useNavGroups(activeGroup);

  // Searching (never on the rail, which has no search box): one flat list of matching pages.
  if (query.trim() && !rail) return <NavSearchResults hits={searchNav(sections, query)} activeHref={activeHref} />;

  return sections.map((section, index) => (
    <Fragment key={section.id}>
      {/* On the rail the labels fold away; a thin rule keeps the sections apart. */}
      {index > 0 && <SidebarSeparator className="hidden group-data-[collapsible=icon]:block" />}
      <SidebarGroup className="group-data-[collapsible=icon]:py-1">
        <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
        <SidebarMenu>
          {section.entries.map((entry) =>
            entry.kind === "link" ? (
              <NavLinkItem key={entry.href} link={entry} active={entry.href === activeHref} />
            ) : rail ? (
              <NavGroupFlyout key={entry.id} group={entry} activeHref={activeHref} />
            ) : (
              <NavGroupItem
                key={entry.id}
                group={entry}
                activeHref={activeHref}
                open={groups.isOpen(entry)}
                onOpenChange={(open) => groups.setOpen(entry, open)}
                animate={groups.toggled}
              />
            ),
          )}
        </SidebarMenu>
      </SidebarGroup>
    </Fragment>
  ));
}

/** What the sidebar's search found: each page with the group it lives in. */
function NavSearchResults({ hits, activeHref }: { hits: NavHit[]; activeHref: string | null }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{hits.length === 0 ? "No pages match" : "Pages"}</SidebarGroupLabel>
      {hits.length === 0 ? (
        <p className="px-3 text-xs text-muted-foreground">Try another word, like “stock” or “sales”.</p>
      ) : (
        <SidebarMenu id={SEARCH_RESULTS_ID}>
          {hits.map((hit) => (
            <NavLinkItem
              key={hit.link.href}
              link={hit.link}
              active={hit.link.href === activeHref}
              hint={hit.group?.label ?? hit.section.label}
            />
          ))}
        </SidebarMenu>
      )}
    </SidebarGroup>
  );
}

/** The "you are here" highlight. One at a time, so it glides from place to place. */
function ActiveHighlight({ className = "inset-0" }: { className?: string }) {
  return (
    <motion.span
      layoutId="sidebar-active-page"
      transition={SPRING}
      aria-hidden
      className={cn(
        "pointer-events-none absolute rounded-xl bg-sidebar-accent group-data-[collapsible=icon]:size-8",
        className,
      )}
    />
  );
}

/** Keeps the current page's link in view when the list is longer than the screen. */
function useRevealWhenActive<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return ref;
}

/** Props for a link into a page: marks the current one and closes the phone drawer once picked. */
function useLinkProps(link: NavLink, active: boolean) {
  const { isMobile, setOpenMobile } = useSidebar();
  return {
    href: link.href,
    "aria-current": active ? ("page" as const) : undefined,
    onClick: () => isMobile && setOpenMobile(false),
    onNavigate: confirmLeave,
  };
}

function NavLinkItem({ link, active, hint }: { link: NavLink; active: boolean; hint?: string }) {
  const tooltipSide = useTooltipSide();
  const linkProps = useLinkProps(link, active);
  const ref = useRevealWhenActive<HTMLLIElement>(active);
  const Icon = link.icon;

  return (
    <SidebarMenuItem ref={ref}>
      {active && <ActiveHighlight />}
      <SidebarMenuButton
        isActive={active}
        className="relative data-active:bg-transparent"
        tooltip={{ children: link.label, side: tooltipSide }}
        render={<Link {...linkProps} />}
      >
        <Icon className="transition-transform duration-200 group-hover/menu-button:translate-x-0.5" />
        <span className="truncate">{link.label}</span>
        {hint && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{hint}</span>}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/** A module group in the expanded sidebar (and the phone drawer): a heading that opens its pages. */
function NavGroupItem({
  group,
  activeHref,
  open,
  onOpenChange,
  animate,
}: {
  group: NavGroup;
  activeHref: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  animate: boolean;
}) {
  const holdsActive = groupHolds(group, activeHref);
  const Icon = group.icon;

  return (
    <SidebarMenuItem>
      {/* Closed with the current page inside: the highlight waits on the heading. */}
      {holdsActive && !open && <ActiveHighlight className="inset-x-0 top-0 h-8" />}
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger
          render={<SidebarMenuButton isActive={holdsActive} className="relative data-active:bg-transparent" />}
        >
          <Icon />
          <span>{group.label}</span>
          <ChevronRight className="ml-auto text-muted-foreground transition-transform duration-200 group-data-[panel-open]/menu-button:rotate-90" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          {/* Mounted on open; it fades in (no height animation, per the motion rules). */}
          <motion.div
            initial={animate ? { opacity: 0, y: -4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.fast, ease: EASE }}
          >
            <SidebarMenuSub className="mt-0.5">
              {group.items.map((item) => (
                <NavSubItem key={item.href} link={item} active={item.href === activeHref} />
              ))}
            </SidebarMenuSub>
          </motion.div>
        </CollapsibleContent>
      </Collapsible>
    </SidebarMenuItem>
  );
}

function NavSubItem({ link, active }: { link: NavLink; active: boolean }) {
  const linkProps = useLinkProps(link, active);
  const ref = useRevealWhenActive<HTMLLIElement>(active);
  const Icon = link.icon;

  return (
    <SidebarMenuSubItem ref={ref}>
      {active && <ActiveHighlight />}
      <SidebarMenuSubButton
        isActive={active}
        // Icons follow the text: plain until the page is selected (or hovered), like the top-level items.
        // shadcn's sub-button tints them with the accent colour all the time.
        className="group/menu-sub-button relative data-active:bg-transparent data-active:font-medium [&>svg]:text-current"
        render={<Link {...linkProps} />}
      >
        <Icon className="transition-transform duration-200 group-hover/menu-sub-button:translate-x-0.5" />
        <span>{link.label}</span>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}

/** A module group on the icon rail: one icon (named in its tooltip) that lists its pages in a flyout. */
function NavGroupFlyout({ group, activeHref }: { group: NavGroup; activeHref: string | null }) {
  const tooltipSide = useTooltipSide();
  const holdsActive = groupHolds(group, activeHref);
  const Icon = group.icon;

  return (
    <SidebarMenuItem>
      {holdsActive && <ActiveHighlight />}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              isActive={holdsActive}
              className="relative data-active:bg-transparent"
              tooltip={{ children: group.label, side: tooltipSide }}
            />
          }
        >
          <Icon className="transition-transform duration-200 group-hover/menu-button:translate-x-0.5" />
          <span>{group.label}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side={tooltipSide} align="start" className="w-auto min-w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
            {group.items.map((item) => (
              <FlyoutItem key={item.href} link={item} active={item.href === activeHref} />
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
}

function FlyoutItem({ link, active }: { link: NavLink; active: boolean }) {
  const linkProps = useLinkProps(link, active);
  const Icon = link.icon;

  return (
    <DropdownMenuItem
      className={cn(active && "bg-accent font-medium text-accent-foreground")}
      render={<Link {...linkProps} />}
    >
      <Icon />
      {link.label}
    </DropdownMenuItem>
  );
}
