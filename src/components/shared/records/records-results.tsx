"use client";

import { useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { UseQueryResult } from "@tanstack/react-query";
import { CloudAlert, RotateCw, SearchX, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ListPagination } from "@/components/shared/list-pagination";
import { FadeIn } from "@/components/shared/motion/stagger";
import { useOnline } from "@/hooks/use-online";
import { ApiError } from "@/lib/api/client";
import type { ListResult } from "@/lib/api/query";
import { DURATION } from "@/lib/motion";
import { RECORD_PAGE_SIZES } from "./use-record-filters";

/**
 * Everything under a Management page's toolbar: a progress line while the
 * next page or filter loads, then exactly one of loading, error (with retry),
 * empty (`empty`, when nothing exists yet), no match, or the list
 * (`children`) with pagination.
 */
export function RecordsResults<T>({
  query,
  noun,
  filtered,
  search,
  onClear,
  empty,
  page,
  pageSize,
  onPage,
  onPageSize,
  hrefForPage,
  children,
}: {
  query: UseQueryResult<ListResult<T>>;
  /** Plural, lowercase: "suppliers". */
  noun: string;
  /** A search or filter is on, so "nothing here" means "nothing matches". */
  filtered: boolean;
  search: string;
  onClear: () => void;
  empty: ReactNode;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  hrefForPage: (page: number) => string;
  children: (items: T[]) => ReactNode;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const data = query.data;
  const switching = query.isPlaceholderData && query.isFetching;

  return (
    <div ref={ref} className="flex scroll-mt-4 flex-col gap-3">
      <div className="relative h-0.5 overflow-hidden rounded-full" aria-hidden>
        <AnimatePresence>
          {switching && (
            <motion.div
              key="loading"
              className="absolute inset-0 bg-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="cafton-indeterminate absolute inset-y-0 left-0 w-1/3 rounded-full bg-primary" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {query.isLoading ? (
          <motion.div key="loading" exit={{ opacity: 0 }} transition={{ duration: DURATION.fast }}>
            <RecordsSkeleton noun={noun} />
          </motion.div>
        ) : query.isError && !data ? (
          <motion.div key="error">
            <RecordsError
              noun={noun}
              message={query.error instanceof ApiError ? query.error.message : undefined}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          </motion.div>
        ) : !data || data.items.length === 0 ? (
          <motion.div key="empty">
            {filtered ? <RecordsNoMatch noun={noun} search={search} onClear={onClear} /> : empty}
          </motion.div>
        ) : (
          <motion.div
            key="list"
            className="flex flex-col gap-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: switching ? 0.55 : 1 }}
            transition={{ duration: DURATION.fast }}
          >
            {children(data.items)}
            <ListPagination
              page={page}
              pageSize={pageSize}
              total={data.total}
              hrefFor={hrefForPage}
              onPage={(p) => {
                onPage(p);
                ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
              }}
              onPageSize={onPageSize}
              pageSizes={RECORD_PAGE_SIZES}
              sizeLabel={`${noun[0].toUpperCase()}${noun.slice(1)} per page`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RecordsSkeleton({ noun, rows = 5 }: { noun: string; rows?: number }) {
  return (
    <div className="flex flex-col gap-2" aria-busy aria-label={`Loading ${noun}`}>
      <Skeleton className="hidden h-4 w-full lg:block" />
      <div className="flex flex-col divide-y overflow-hidden rounded-2xl border">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2 px-4 py-3 lg:flex-row lg:items-center lg:gap-6 lg:py-3">
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

function RecordsError({
  noun,
  message,
  onRetry,
  retrying,
}: {
  noun: string;
  message?: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  const online = useOnline();
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">{online ? <CloudAlert /> : <WifiOff />}</EmptyMedia>
          <EmptyTitle>{online ? `Couldn't load ${noun}` : "You're offline"}</EmptyTitle>
          <EmptyDescription>
            {online
              ? (message ?? "Something went wrong on the way. Try again in a moment.")
              : "The list will load once this device is back online."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onRetry} disabled={retrying}>
            {retrying ? <Spinner data-icon="inline-start" /> : <RotateCw data-icon="inline-start" />}
            {retrying ? "Trying again…" : "Try again"}
          </Button>
        </EmptyContent>
      </Empty>
    </FadeIn>
  );
}

function RecordsNoMatch({ noun, search, onClear }: { noun: string; search: string; onClear: () => void }) {
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX />
          </EmptyMedia>
          <EmptyTitle>{search ? `No ${noun} match “${search}”` : `No ${noun} here`}</EmptyTitle>
          <EmptyDescription>
            {search
              ? "Check the spelling, or try fewer words."
              : "Nothing is archived. Clear the filter to see the rest."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onClear}>
            Clear filters
          </Button>
        </EmptyContent>
      </Empty>
    </FadeIn>
  );
}

/** "Nothing here yet": shown when the list is empty without any filter. */
export function RecordsEmpty({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <FadeIn>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">{icon}</EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {action && <EmptyContent>{action}</EmptyContent>}
      </Empty>
    </FadeIn>
  );
}
