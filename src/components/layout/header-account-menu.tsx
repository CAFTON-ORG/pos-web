"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, KeyRound, LogOut, SlidersHorizontal, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { useLogout } from "@/features/auth/hooks/use-login";
import { useMe } from "@/features/auth/hooks/use-me";
import { ROLE_LABELS } from "@/features/auth/types";
import { confirmLeave } from "@/lib/leave-guard";

/**
 * Who's signed in, at the right of the header: avatar and name (just the
 * avatar on phones), and the account menu. Signing out is how a shared
 * register changes hands at the end of a shift, so it stays one click away.
 * This is the only place account controls live (not the sidebar).
 */
export function HeaderAccountMenu() {
  const router = useRouter();
  const { data: me } = useMe();
  const logout = useLogout();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" className="h-10 gap-2 px-1.5 md:pr-2" aria-label="Account menu" />}
      >
        <PersonAvatar name={me?.name} email={me?.email ?? "?"} seed={me?.id} className="size-8 shrink-0" />
        <span className="hidden min-w-0 flex-col items-start text-left leading-tight md:flex">
          <span className="max-w-36 truncate text-sm font-medium">{me?.name ?? "…"}</span>
          <span className="text-xs font-normal text-muted-foreground">{me ? ROLE_LABELS[me.role] : ""}</span>
        </span>
        <ChevronDown className="hidden text-muted-foreground md:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col">
            <span className="truncate text-sm font-medium text-foreground">{me?.name}</span>
            <span className="truncate text-xs font-normal">{me?.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href={ROUTES.account} onNavigate={confirmLeave} />}>
            <UserIcon /> My profile
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={`${ROUTES.account}#security`} onNavigate={confirmLeave} />}>
            <KeyRound /> Account settings
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href={`${ROUTES.settings}?tab=device`} onNavigate={confirmLeave} />}>
            <SlidersHorizontal /> Preferences
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => logout.mutate(undefined, { onSettled: () => router.push(ROUTES.login) })}
          >
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
