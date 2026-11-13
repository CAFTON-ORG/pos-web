"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks/use-session";
import type { ListResult } from "@/lib/api/query";

/** What a simple master-record API offers: suppliers, customers, locations. */
export type RecordApi<T, ListParams, CreateInput, UpdateInput> = {
  list: (token: string, params: ListParams) => Promise<ListResult<T>>;
  get: (token: string, id: string) => Promise<T>;
  create: (token: string, input: CreateInput) => Promise<T>;
  update: (token: string, id: string, input: UpdateInput) => Promise<T>;
  archive: (token: string, id: string) => Promise<T>;
  restore: (token: string, id: string) => Promise<T>;
};

/**
 * The React Query hooks every master-record page needs, keyed under `key`:
 * a page of the list, one record (seeded from any loaded list, then read again),
 * and create / update / archive / restore, which refresh every cached list.
 */
export function createRecordHooks<T extends { id: string }, ListParams, CreateInput, UpdateInput>(
  key: string,
  api: RecordApi<T, ListParams, CreateInput, UpdateInput>,
) {
  const allKey = [key] as const;
  const listKey = [key, "list"] as const;
  const detailKey = (id: string) => [key, "detail", id] as const;

  function useList(params: ListParams, enabled = true): UseQueryResult<ListResult<T>, Error> {
    const { data: session } = useSession();
    return useQuery<ListResult<T>>({
      queryKey: [...listKey, params],
      queryFn: () => api.list(session!.accessToken, params),
      enabled: enabled && !!session,
      placeholderData: keepPreviousData,
      retry: false,
    });
  }

  function useOne(id: string | null): UseQueryResult<T, Error> {
    const { data: session } = useSession();
    const queryClient = useQueryClient();
    return useQuery<T, Error, T, ReturnType<typeof detailKey>>({
      queryKey: detailKey(id ?? ""),
      queryFn: () => api.get(session!.accessToken, id!),
      enabled: !!id && !!session,
      retry: false,
      // The row from a list already on screen, shown at once; stale from the start, so it's read again right away.
      initialDataUpdatedAt: 0,
      initialData: (): T | undefined => {
        if (!id) return undefined;
        for (const [, list] of queryClient.getQueriesData<ListResult<T>>({ queryKey: listKey })) {
          const found = list?.items.find((row) => row.id === id);
          if (found) return found;
        }
        return undefined;
      },
    });
  }

  /** After a change: the record itself right away, then every list (order, filters and counts may move). */
  function useSettle() {
    const queryClient = useQueryClient();
    return (record: T) => {
      queryClient.setQueryData(detailKey(record.id), record);
      return queryClient.invalidateQueries({ queryKey: allKey });
    };
  }

  function useCreate() {
    const { data: session } = useSession();
    const settle = useSettle();
    return useMutation({
      mutationFn: (input: CreateInput) => api.create(session!.accessToken, input),
      onSuccess: settle,
    });
  }

  function useUpdate() {
    const { data: session } = useSession();
    const settle = useSettle();
    return useMutation({
      mutationFn: ({ id, input }: { id: string; input: UpdateInput }) => api.update(session!.accessToken, id, input),
      onSuccess: settle,
    });
  }

  function useSetArchived() {
    const { data: session } = useSession();
    const settle = useSettle();
    return useMutation({
      mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
        archived ? api.archive(session!.accessToken, id) : api.restore(session!.accessToken, id),
      onSuccess: settle,
    });
  }

  return { allKey, listKey, detailKey, useList, useOne, useCreate, useUpdate, useSetArchived, useSettle };
}
