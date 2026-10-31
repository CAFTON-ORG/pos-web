"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, LogOut, User as UserIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { ROUTES } from "@/constants/routes";
import { confirmLeave } from "@/lib/leave-guard";
import { useMe } from "@/features/auth/hooks/use-me";
import { useLogout } from "@/features/auth/hooks/use-login";
import { ROLE_LABELS } from "@/features/auth/types";
import { cn } from "@/lib/utils";

/** The signed-in person pinned to the bottom of the sidebar — doubles as the
 * trigger for the account/sign-out menu. Signing out is the main way a shared
 * register changes hands at the end of a shift, so it stays one click away. */
export function SidebarUserMenu({ collapsed }: { collapsed?: boolean }) {
  const router = useRouter();
  const { data: me } = useMe();
  const logout = useLogout();

  function handleLogout() {
    logout.mutate(undefined, { onSettled: () => router.push(ROUTES.login) });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className={cn(
              "flex w-full items-center gap-2 rounded-md p-2 text-left transition-colors hover:bg-accent/50",
              collapsed && "justify-center",
            )}
          >
            <PersonAvatar name={me?.name} email={me?.email ?? "?"} seed={me?.id} className="size-8 shrink-0" />
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{me?.name ?? "…"}</p>
                  <p className="truncate text-xs text-muted-foreground">{me ? ROLE_LABELS[me.role] : ""}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </>
            )}
          </button>
        }
      />
      {/* Fixed width — DropdownMenuContent otherwise sizes itself to match
          the trigger, which collapses to a small icon button here. */}
      <DropdownMenuContent align="end" side="top" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{me?.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            render={
              <Link href={ROUTES.account} onNavigate={confirmLeave} className="flex items-center gap-2">
                <UserIcon className="size-4" /> Account
              </Link>
            }
          />
          <DropdownMenuItem onClick={handleLogout} variant="destructive">
            <LogOut className="size-4" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
