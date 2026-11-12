"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, ChevronsUpDown, Store, Warehouse } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useCurrentLocation } from "@/features/locations/hooks/use-current-location";
import { typeLabel, type StockLocation } from "@/features/locations/types";
import { loadCart } from "@/features/register/lib/cart-storage";
import { useTooltipSide } from "./use-tooltip-side";

function LocationIcon({ type, className }: { type: StockLocation["type"]; className?: string }) {
  return type === "WAREHOUSE" ? <Warehouse className={className} /> : <Store className={className} />;
}

/**
 * Which store or warehouse this device works at, under the brand. Only shown
 * when the person works at more than one. The Register rings up sales there
 * and inventory reads and changes stock there. With a sale in the Register's
 * cart it asks first: the sale stays, but will be rung up at the new place.
 */
export function LocationSwitcher() {
  const { locations, current, multiple, choose } = useCurrentLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  const tooltipSide = useTooltipSide();
  const [pending, setPending] = useState<StockLocation | null>(null);

  if (!multiple || !current) return null;

  function apply(location: StockLocation) {
    choose(location.id);
    setPending(null);
    if (isMobile) setOpenMobile(false);
    toast.success(`Working at ${location.name}.`);
  }

  function pick(location: StockLocation) {
    if (location.id === current?.id) return;
    if (loadCart()) setPending(location);
    else apply(location);
  }

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              aria-label={`Location: ${current.name}. Switch location`}
              tooltip={{ children: `${current.name} · switch location`, side: tooltipSide }}
              className="border border-sidebar-border"
            />
          }
        >
          <LocationIcon type={current.type} />
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm font-medium">{current.name}</span>
          </span>
          <ChevronsUpDown className="ml-auto text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side={isMobile ? "bottom" : tooltipSide} align="start" className="w-auto min-w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Work at</DropdownMenuLabel>
            {locations.map((location) => {
              const selected = location.id === current.id;
              return (
                <DropdownMenuItem key={location.id} onClick={() => pick(location)} aria-current={selected || undefined}>
                  <LocationIcon type={location.type} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{location.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {typeLabel(location.type)}
                      {location.isDefault && " · default"}
                    </span>
                  </span>
                  {selected && <Check className="ml-auto" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to {pending?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              There&apos;s a sale in the Register&apos;s cart. It stays there, and will be rung up at {pending?.name}{" "}
              instead of {current.name}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay at {current.name}</AlertDialogCancel>
            <AlertDialogAction onClick={() => pending && apply(pending)}>Switch</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarMenuItem>
  );
}
