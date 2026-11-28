"use client";

import { useSyncExternalStore } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { employeesService } from "../services/employees.service";
import { employeesKey, useEmployeeCacheWriter } from "./use-employees";
import type { Employee, InviteEmployeeInput, UpdateEmployeeInput } from "../types";

function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: employeesKey });
}

export function useInviteEmployee() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (input: InviteEmployeeInput) => employeesService.invite(session!.accessToken, input),
    onSuccess: invalidate,
  });
}

export function useUpdateEmployee() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();
  const write = useEmployeeCacheWriter();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEmployeeInput }) =>
      employeesService.update(session!.accessToken, id, input),
    onSuccess: (updated) => {
      if (updated) write(updated.id, () => updated);
      return invalidate();
    },
  });
}

/* Resend cooldown: one minute per person, shared by the row menu and the sheet. */
const COOLDOWN_MS = 60_000;
const resentAt = new Map<string, number>();
const listeners = new Set<() => void>();
let version = 0;
function markResent(id: string) {
  resentAt.set(id, Date.now());
  version += 1;
  listeners.forEach((l) => l());
  // Wake subscribers again when the cooldown runs out.
  setTimeout(() => {
    version += 1;
    listeners.forEach((l) => l());
  }, COOLDOWN_MS + 50);
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Resend an invite. `coolingDown(id)` is true for a minute after a send, so it can't be spammed. */
export function useResendInvite() {
  const { data: session } = useSession();
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );

  const mutation = useMutation({
    mutationFn: (id: string) => employeesService.resendInvite(session!.accessToken, id),
    onSuccess: ({ inviteSent }, id) => {
      if (inviteSent) markResent(id);
    },
  });

  const coolingDown = (id: string) => Date.now() - (resentAt.get(id) ?? 0) < COOLDOWN_MS;
  const sending = (id: string) => mutation.isPending && mutation.variables === id;
  return { ...mutation, coolingDown, sending };
}

/**
 * Disable or enable, updating the row at once. Enabling someone who never
 * signed in puts them back to Invited (the API decides; we guess the same
 * way and correct it from the answer). Rolls back if the request fails.
 */
export function useSetEmployeeEnabled() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();
  const write = useEmployeeCacheWriter();

  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean; previous: Employee }) =>
      enabled ? employeesService.enable(session!.accessToken, id) : employeesService.disable(session!.accessToken, id),
    onMutate: ({ id, enabled, previous }) => {
      write(id, (e) => ({
        ...e,
        status: !enabled ? "DISABLED" : previous.lastLoginAt ? "ACTIVE" : "INVITED",
      }));
    },
    onError: (_error, { id, previous }) => write(id, () => previous),
    onSuccess: (updated) => {
      if (updated) write(updated.id, () => updated);
    },
    onSettled: invalidate,
  });
}

/** Removes someone from the business; the lists and counts reload. */
export function useRemoveEmployee() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: (id: string) => employeesService.remove(session!.accessToken, id),
    onSettled: invalidate,
  });
}

export function useSignOutEmployee() {
  const { data: session } = useSession();

  return useMutation({
    mutationFn: (id: string) => employeesService.signOutEverywhere(session!.accessToken, id),
  });
}
