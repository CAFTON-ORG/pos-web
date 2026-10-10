"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import { employeesService } from "../services/employees.service";
import { employeesKey } from "./use-employees";
import type { InviteEmployeeInput, UpdateEmployeeInput } from "../types";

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

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEmployeeInput }) =>
      employeesService.update(session!.accessToken, id, input),
    onSuccess: invalidate,
  });
}

export function useResendInvite() {
  const { data: session } = useSession();

  return useMutation({
    mutationFn: (id: string) => employeesService.resendInvite(session!.accessToken, id),
  });
}

export function useSetEmployeeEnabled() {
  const { data: session } = useSession();
  const invalidate = useInvalidate();

  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      enabled
        ? employeesService.enable(session!.accessToken, id)
        : employeesService.disable(session!.accessToken, id),
    onSuccess: invalidate,
  });
}

export function useSignOutEmployee() {
  const { data: session } = useSession();

  return useMutation({
    mutationFn: (id: string) => employeesService.signOutEverywhere(session!.accessToken, id),
  });
}
