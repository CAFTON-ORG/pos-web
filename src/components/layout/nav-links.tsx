"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { SPRING } from "@/lib/motion";
import { LayoutDashboard, Package, ReceiptText, Settings, ShoppingCart, Users, type LucideIcon } from "lucide-react";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import type { Role } from "@/features/auth/types";
import { confirmLeave } from "@/lib/leave-guard";
import { useTooltipSide } from "./use-tooltip-side";

// `roles` hides a link from everyone else. Hiding is only for tidiness — the
// API is what actually enforces who can do what.
const links: { href: string; label: string; icon: LucideIcon; roles?: Role[] }[] = [
  { href: ROUTES.dashboard, label: "Dashboard", icon: LayoutDashboard },
  { href: ROUTES.register, label: "Register", icon: ShoppingCart },
  { href: ROUTES.sales, label: "Sales", icon: ReceiptText },
  { href: ROUTES.products, label: "Products", icon: Package },
  { href: ROUTES.employees, label: "Employees", icon: Users, roles: ["ADMIN"] },
  // Everyone: employees get this device's settings; the store's own are admin-only inside.
  { href: ROUTES.settings, label: "Settings", icon: Settings },
];

/** The app's pages, as sidebar menu items. On the icon rail each shows its name in a tooltip. */
export function NavLinks() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const { isMobile, setOpenMobile } = useSidebar();
  const tooltipSide = useTooltipSide();

  const visible = links.filter((link) => !link.roles || (me && link.roles.includes(me.role)));

  return (
    <SidebarMenu>
      {visible.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <SidebarMenuItem key={href}>
            {/* One shared highlight that slides to the current page (a
                layoutId), instead of each item switching its own on and off.
                It sits under the button; the button's own active fill is off. */}
            {isActive && (
              <motion.span
                layoutId="sidebar-active-page"
                transition={SPRING}
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-xl bg-sidebar-accent group-data-[collapsible=icon]:size-8"
              />
            )}
            <SidebarMenuButton
              isActive={isActive}
              className="relative data-active:bg-transparent"
              tooltip={{ children: label, side: tooltipSide }}
              render={
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  // The phone drawer closes once a page is picked.
                  onClick={() => isMobile && setOpenMobile(false)}
                  onNavigate={confirmLeave}
                />
              }
            >
              <Icon className="transition-transform duration-200 group-hover/menu-button:translate-x-0.5" />
              <span>{label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
