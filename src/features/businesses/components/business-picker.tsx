"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, Check, ChevronRight, MailOpen, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ROUTES } from "@/constants/routes";
import { useMe } from "@/features/auth/hooks/use-me";
import { MEMBERSHIP_ROLE_LABELS } from "@/features/auth/types";
import { errorMessage } from "@/features/auth/components/form-error";
import { timeAgo } from "@/features/employees/lib/format";
import {
  useAcceptInvitation,
  useDeclineInvitation,
  useInvitations,
  useMyBusinesses,
  useSwitchBusiness,
} from "../hooks/use-businesses";

/**
 * Your businesses (pos-web#174), as a page: shown after signing in when
 * there's no business to land in. Pick one to work in, answer an invitation,
 * or create a business. With nothing to pick or answer, it goes straight to
 * creating one. Inside the app the same list opens in a modal (BusinessDialogs).
 */
export function BusinessPicker() {
  const router = useRouter();
  const { data: me } = useMe();
  const businesses = useMyBusinesses();
  const invitations = useInvitations();
  const [leaving, setLeaving] = useState(false);

  const nothing = businesses.data?.length === 0 && invitations.data?.length === 0;
  useEffect(() => {
    if (nothing) router.replace(ROUTES.newBusiness);
  }, [nothing, router]);

  if (leaving || nothing) return <SplashScreen />;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">Your businesses</h1>
        <p className="text-sm text-muted-foreground text-pretty">
          {me?.business ? "Switch to another business, or create a new one." : "Pick where you're working today."}
        </p>
      </div>

      <BusinessList
        onLeaving={() => setLeaving(true)}
        onFailed={() => setLeaving(false)}
        onEntered={() => router.push(ROUTES.dashboard)}
      />

      <Button
        variant="outline"
        size="lg"
        className="self-start"
        nativeButton={false}
        render={<Link href={ROUTES.newBusiness} />}
      >
        <Plus data-icon="inline-start" />
        Create a business
      </Button>
    </div>
  );
}

/**
 * The person's invitations (Join / Decline) and businesses (click to work
 * there), for the picker page and the "All businesses" modal. Entering a
 * business swaps the session (see useEnterSession); the caller says what
 * happens around it.
 */
export function BusinessList({
  onLeaving,
  onEntered,
  onFailed,
  onCurrent = onEntered,
}: {
  /** A switch or join started: the session is about to change. */
  onLeaving?: () => void;
  /** Now working in the chosen business. */
  onEntered: () => void;
  /** The switch or join failed (it was reported in a toast). */
  onFailed?: () => void;
  /** The business already being worked in was picked (default: as if entered). */
  onCurrent?: () => void;
}) {
  const { data: me } = useMe();
  const businesses = useMyBusinesses();
  const invitations = useInvitations();
  const switchBusiness = useSwitchBusiness();
  const accept = useAcceptInvitation();
  const decline = useDeclineInvitation();
  const [now] = useState(() => Date.now());
  const currentId = me?.business?.id;
  const loading = businesses.isLoading || invitations.isLoading;
  const failed = (error: unknown) => {
    onFailed?.();
    toast.error(errorMessage(error));
  };

  function open(businessId: string) {
    if (businessId === currentId) return onCurrent();
    onLeaving?.();
    switchBusiness.mutate(businessId, { onSuccess: onEntered, onError: failed });
  }

  function join(membershipId: string, name: string) {
    onLeaving?.();
    accept.mutate(membershipId, {
      onSuccess: () => {
        toast.success(`You joined ${name}.`);
        onEntered();
      },
      onError: failed,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {(invitations.data?.length ?? 0) > 0 && (
        <section aria-labelledby="invitations" className="flex flex-col gap-3">
          <h2 id="invitations" className="text-sm font-medium text-muted-foreground">
            Invitations
          </h2>
          <ItemGroup className="gap-2">
            {invitations.data!.map((invite) => (
              <Item key={invite.membershipId} variant="outline">
                <ItemMedia variant="icon">
                  <MailOpen />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{invite.business.name}</ItemTitle>
                  <ItemDescription>
                    Invited you as {MEMBERSHIP_ROLE_LABELS[invite.role].toLowerCase()} ·{" "}
                    {timeAgo(invite.invitedAt, now).toLowerCase()}
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={decline.isPending}
                    onClick={() =>
                      decline.mutate(invite.membershipId, {
                        onSuccess: () => toast.success(`Declined ${invite.business.name}'s invitation.`),
                        onError: (error) => toast.error(errorMessage(error)),
                      })
                    }
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    disabled={accept.isPending}
                    onClick={() => join(invite.membershipId, invite.business.name)}
                  >
                    {accept.isPending && accept.variables === invite.membershipId && (
                      <Spinner data-icon="inline-start" />
                    )}
                    Join
                  </Button>
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </section>
      )}

      <section aria-labelledby="mine" className="flex flex-col gap-3">
        <h2 id="mine" className="text-sm font-medium text-muted-foreground">
          {loading || (businesses.data?.length ?? 0) > 0 ? "Businesses you work in" : "No businesses yet"}
        </h2>
        {loading ? (
          <div className="flex flex-col gap-2" aria-busy>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : (
          <ItemGroup className="gap-2">
            {businesses.data!.map((business) => {
              const current = business.id === currentId;
              return (
                <Item
                  key={business.id}
                  variant="outline"
                  render={
                    <button
                      type="button"
                      aria-current={current || undefined}
                      disabled={switchBusiness.isPending}
                      onClick={() => open(business.id)}
                    />
                  }
                  className="text-left"
                >
                  <ItemMedia variant="icon">
                    <Building2 />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>
                      {business.name}
                      {current && <Badge variant="secondary">Current</Badge>}
                    </ItemTitle>
                    <ItemDescription>
                      {MEMBERSHIP_ROLE_LABELS[business.role]}
                      {business.lastActiveAt && ` · last used ${timeAgo(business.lastActiveAt, now).toLowerCase()}`}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    {switchBusiness.isPending && switchBusiness.variables === business.id ? (
                      <Spinner />
                    ) : current ? (
                      <Check className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="size-4 text-muted-foreground" />
                    )}
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
        )}
      </section>
    </div>
  );
}
