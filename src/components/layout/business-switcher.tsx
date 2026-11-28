"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, Check, ChevronsUpDown, LayoutGrid, Plus } from "lucide-react";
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
import { Spinner } from "@/components/ui/spinner";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { MEMBERSHIP_ROLE_LABELS } from "@/features/auth/types";
import { errorMessage } from "@/features/auth/components/form-error";
import { useMyBusinesses, useSwitchBusiness } from "@/features/businesses/hooks/use-businesses";
import { openBusinessDialog } from "@/features/businesses/lib/business-dialog";
import { useTooltipSide } from "./use-tooltip-side";

/**
 * Which business this session works in, at the top of the sidebar
 * (pos-web#174), and the way to another: the person's other businesses, and
 * "All businesses" (with invitations) and "Create business", which open in a
 * modal over the page (BusinessDialogs). Switching
 * clears everything cached for the old business before the new one loads
 * (see useEnterSession), and each business keeps its own Register cart.
 */
export function BusinessSwitcher() {
  const router = useRouter();
  const { data: me } = useMe();
  const businesses = useMyBusinesses();
  const switchBusiness = useSwitchBusiness();
  const { isMobile, setOpenMobile } = useSidebar();
  const tooltipSide = useTooltipSide();
  const current = me?.business;
  if (!current || !me.membershipRole) return null;

  function pick(id: string) {
    if (id === current?.id) return;
    if (isMobile) setOpenMobile(false);
    switchBusiness.mutate(id, {
      onSuccess: (result) => {
        toast.success(`Working in ${result.user.business?.name ?? "the business"}.`);
        router.push(ROUTES.dashboard);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  }

  const others = (businesses.data ?? []).filter((b) => b.id !== current.id);

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              size="lg"
              aria-label={`Business: ${current.name}. Switch business`}
              tooltip={{ children: `${current.name} · switch business`, side: tooltipSide }}
              className="border border-sidebar-border"
            />
          }
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            {switchBusiness.isPending ? <Spinner /> : <Building2 className="size-4" />}
          </span>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm font-medium">{current.name}</span>
            <span className="truncate text-xs text-muted-foreground">{MEMBERSHIP_ROLE_LABELS[me.membershipRole]}</span>
          </span>
          <ChevronsUpDown className="ml-auto text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side={isMobile ? "bottom" : tooltipSide} align="start" className="w-auto min-w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Businesses</DropdownMenuLabel>
            <DropdownMenuItem aria-current>
              <Building2 />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{current.name}</span>
                <span className="text-xs text-muted-foreground">{MEMBERSHIP_ROLE_LABELS[me.membershipRole]}</span>
              </span>
              <Check className="ml-auto" />
            </DropdownMenuItem>
            {others.map((business) => (
              <DropdownMenuItem key={business.id} disabled={switchBusiness.isPending} onClick={() => pick(business.id)}>
                <Building2 />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{business.name}</span>
                  <span className="text-xs text-muted-foreground">{MEMBERSHIP_ROLE_LABELS[business.role]}</span>
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => openBusinessDialog("all")}>
              <LayoutGrid />
              All businesses
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openBusinessDialog("new")}>
              <Plus />
              Create business
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
}
