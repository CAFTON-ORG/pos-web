"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession, useSetSession } from "@/features/auth/hooks/use-session";
import type { AuthResult } from "@/features/auth/types";
import { setCurrentBusinessId } from "@/lib/current-business";
import { authKeys } from "@/lib/auth/query-keys";
import { businessesService } from "../services/businesses.service";
import type { NewBusinessInput } from "../types";

export const businessKeys = {
  mine: ["businesses", "mine"] as const,
  invitations: ["businesses", "invitations"] as const,
  requests: ["businesses", "requests"] as const,
};

/**
 * Takes on a session that works in another business (or none): everything
 * cached belonged to the old one, so all of it goes before the new token is
 * used. Nothing from the previous business can show, even for a frame: the
 * dashboard shows its splash until `me` has loaded again.
 */
export function useEnterSession() {
  const queryClient = useQueryClient();
  const setSession = useSetSession();
  return (result: AuthResult) => {
    queryClient.clear();
    setCurrentBusinessId(result.user.business?.id ?? null);
    // Set after clear(), which would otherwise wipe it right back out.
    setSession({ accessToken: result.accessToken });
  };
}

/** The businesses the signed-in person can work in, most recently used first. */
export function useMyBusinesses() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: businessKeys.mine,
    queryFn: () => businessesService.listMine(session!.accessToken),
    enabled: !!session,
  });
}

/** Businesses waiting for the person's answer. */
export function useInvitations() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: businessKeys.invitations,
    queryFn: () => businessesService.invitations(session!.accessToken),
    enabled: !!session,
  });
}

/** A mutation whose answer is a new session: entered on success. */
function useSessionMutation<V>(run: (accessToken: string, input: V) => Promise<AuthResult>) {
  const { data: session } = useSession();
  const enter = useEnterSession();
  return useMutation({
    mutationFn: (input: V) => run(session!.accessToken, input),
    onSuccess: enter,
  });
}

/**
 * Creates a business. The first one answers with a session in it, entered
 * here; any after it is sent for Cafton's approval and the session stays.
 */
export function useCreateBusiness() {
  const { data: session } = useSession();
  const enter = useEnterSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewBusinessInput) => businessesService.create(session!.accessToken, input),
    onSuccess: (result) => {
      if ("request" in result) queryClient.invalidateQueries({ queryKey: businessKeys.requests });
      else enter(result);
    },
  });
}

/** The person's requests for another business: waiting, or recently turned down. */
export function useBusinessRequests() {
  const { data: session } = useSession();
  return useQuery({
    queryKey: businessKeys.requests,
    queryFn: () => businessesService.requests(session!.accessToken),
    enabled: !!session,
  });
}

export function useCancelBusinessRequest() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) => businessesService.cancelRequest(session!.accessToken, requestId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: businessKeys.requests }),
  });
}

export const useSwitchBusiness = () =>
  useSessionMutation((token, businessId: string) => businessesService.switchTo(token, businessId));

export const useAcceptInvitation = () =>
  useSessionMutation((token, membershipId: string) => businessesService.acceptInvitation(token, membershipId));

export const useTransferOwnership = () =>
  useSessionMutation((token, membershipId: string) => businessesService.transferOwnership(token, membershipId));

export const useLeaveBusiness = () => useSessionMutation((token) => businessesService.leave(token));

export const useDeleteBusiness = () =>
  useSessionMutation((token, confirmName: string) => businessesService.remove(token, confirmName));

export function useDeclineInvitation() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (membershipId: string) => businessesService.declineInvitation(session!.accessToken, membershipId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: businessKeys.invitations }),
  });
}

/** Renames the business or changes its time zone; who's signed in (`me`) carries the name. */
export function useUpdateBusiness() {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; timezone?: string }) => businessesService.update(session!.accessToken, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.me });
      queryClient.invalidateQueries({ queryKey: businessKeys.mine });
    },
  });
}
