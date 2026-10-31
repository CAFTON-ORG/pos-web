"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ReceiptText, Settings, ShoppingCart, Users, type LucideIcon } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import type { Role } from "@/features/auth/types";
import { confirmLeave } from "@/lib/leave-guard";
import { cn } from "@/lib/utils";

// `roles` hides a link from everyone else. Hiding is only for tidiness — the
// API is what actually enforces who can do what.
const links: { href: string; label: string; icon: LucideIcon; roles?: Role[] }[] = [
  { href: ROUTES.dashboard, label: "Dashboard", icon: LayoutDashboard },
  { href: ROUTES.register, label: "Register", icon: ShoppingCart },
  { href: ROUTES.sales, label: "Sales", icon: ReceiptText },
  { href: ROUTES.products, label: "Products", icon: Package },
  { href: ROUTES.employees, label: "Employees", icon: Users, roles: ["ADMIN"] },
  { href: ROUTES.settings, label: "Settings", icon: Settings, roles: ["ADMIN"] },
];

export function NavLinks({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: me } = useMe();

  const visible = links.filter((link) => !link.roles || (me && link.roles.includes(me.role)));

  return (
    <nav className="flex flex-col gap-1">
      {visible.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            onNavigate={confirmLeave}
            title={collapsed ? label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              collapsed && "justify-center px-2",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
