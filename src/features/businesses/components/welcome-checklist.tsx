"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, PackagePlus, ReceiptText, ScanBarcode, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { useSettingsModal } from "@/features/settings/hooks/use-settings-modal";

/** `?welcome=1`: the dashboard right after a business was created (pos-web#173). */
export const WELCOME_PARAM = "welcome";

/**
 * The first things to do in a new business, once, on the dashboard: add what
 * you sell, ring a sale, invite your staff, fill in the receipt. Dismissing it
 * drops it from the URL; it doesn't come back.
 */
export function WelcomeChecklist() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const settings = useSettingsModal();
  const { data: me } = useMe();
  if (searchParams.get(WELCOME_PARAM) !== "1" || !me?.business) return null;

  function dismiss() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(WELCOME_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const steps = [
    {
      icon: PackagePlus,
      title: "Add what you sell",
      description: "Products, prices and starting stock.",
      href: ROUTES.products,
    },
    {
      icon: ScanBarcode,
      title: "Ring up a sale",
      description: "Open the Register and try a sale.",
      href: ROUTES.register,
    },
    {
      icon: UserPlus,
      title: "Invite your staff",
      description: "Cashiers and managers, each with their own access.",
      href: ROUTES.employees,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{me.business.name} is ready</CardTitle>
        <CardDescription>
          A few things to get the counter going. You can come back to any of them later.
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={dismiss}>
            <X />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ItemGroup className="gap-2">
          {steps.map((step) => (
            <Item key={step.title} variant="outline" render={<Link href={step.href} />}>
              <ItemMedia variant="icon">
                <step.icon />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{step.title}</ItemTitle>
                <ItemDescription>{step.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRight className="size-4 text-muted-foreground" />
              </ItemActions>
            </Item>
          ))}
          <Item
            variant="outline"
            render={<button type="button" onClick={() => settings.open("store")} />}
            className="text-left"
          >
            <ItemMedia variant="icon">
              <ReceiptText />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Fill in your receipt</ItemTitle>
              <ItemDescription>Address, TIN and the lines printed on every receipt.</ItemDescription>
            </ItemContent>
            <ItemActions>
              <ChevronRight className="size-4 text-muted-foreground" />
            </ItemActions>
          </Item>
        </ItemGroup>
      </CardContent>
    </Card>
  );
}
