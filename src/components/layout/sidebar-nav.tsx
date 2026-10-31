import Link from "next/link";
import { Store } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { confirmLeave } from "@/lib/leave-guard";
import { NavLinks } from "./nav-links";
import { SidebarUserMenu } from "./sidebar-user-menu";
import { ThemeToggleItem } from "@/components/shared/theme-toggle";

/** The nav content shown inside the mobile Sheet drawer — always expanded,
 * since there's no room-saving reason to collapse a full-width overlay. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href={ROUTES.dashboard} onClick={onNavigate} onNavigate={confirmLeave} className="flex items-center gap-2 px-2">
        <Store className="size-6" />
        <span className="text-lg font-semibold">Cafton POS</span>
      </Link>

      <NavLinks onNavigate={onNavigate} />

      <div className="mt-auto flex flex-col gap-1">
        <ThemeToggleItem />
        <SidebarUserMenu />
      </div>
    </div>
  );
}
