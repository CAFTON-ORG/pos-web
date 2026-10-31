"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, LogOut, User as UserIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ROUTES } from "@/constants/routes";
import { confirmLeave } from "@/lib/leave-guard";
import { useMe } from "@/features/auth/hooks/use-me";
import { useLogout } from "@/features/auth/hooks/use-login";
import { ROLE_LABELS } from "@/features/auth/types";

/** The signed-in person pinned to the bottom of the sidebar — doubles as the
 * trigger for the account/sign-out menu. Signing out is the main way a shared
 * register changes hands at the end of a shift, so it stays one click away. */
export function SidebarUserMenu() {
  const router = useRouter();
  const { data: me } = useMe();
  const logout = useLogout();
  const { isMobile, setOpenMobile } = useSidebar();

  function handleLogout() {
    logout.mutate(undefined, { onSettled: () => router.push(ROUTES.login) });
  }

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuButton size="lg" aria-label="Account menu" />}>
          <PersonAvatar name={me?.name} email={me?.email ?? "?"} seed={me?.id} className="size-8 shrink-0" />
          <div className="grid min-w-0 flex-1 text-left leading-tight">
            <span className="truncate text-sm font-medium">{me?.name ?? "…"}</span>
            <span className="truncate text-xs text-muted-foreground">{me ? ROLE_LABELS[me.role] : ""}</span>
          </div>
          <ChevronsUpDown className="ml-auto" />
        </DropdownMenuTrigger>
        {/* Fixed width — the content otherwise matches the trigger, which is an icon on the rail. */}
        <DropdownMenuContent align="end" side={isMobile ? "bottom" : "top"} className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="truncate">{me?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              render={
                <Link
                  href={ROUTES.account}
                  onClick={() => isMobile && setOpenMobile(false)}
                  onNavigate={confirmLeave}
                />
              }
            >
              <UserIcon /> Account
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout} variant="destructive">
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
}
