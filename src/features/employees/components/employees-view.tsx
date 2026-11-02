"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { ListPagination } from "@/components/shared/list-pagination";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { useUrlState } from "@/hooks/use-url-state";
import { useRequireRole } from "@/features/auth/hooks/use-require-role";
import { ApiError } from "@/lib/api/client";
import { DURATION } from "@/lib/motion";
import { useEmployeeCounts, useEmployees } from "../hooks/use-employees";
import { useEmployeeFilters } from "../hooks/use-employee-filters";
import { PAGE_SIZES } from "../lib/filters";
import { useEmployeeActions } from "./employee-actions";
import { EmployeeSheet } from "./employee-sheet";
import { EmployeesList } from "./employees-list";
import { EmployeesError, EmployeesNoMatch, EmployeesOnboarding, EmployeesSkeleton } from "./employees-states";
import { EmployeesToolbar } from "./employees-toolbar";
import { InviteEmployeeDialog } from "./invite-employee-dialog";

/**
 * Admin-only: everyone who can sign in to the POS. Search, filters, sort, the
 * page and the open person all live in the URL, so refresh, Back and shared
 * links keep the view. `?status=` comes from the dashboard's staff tiles;
 * `?invite=1` (a quick action) opens Add employee.
 */
export function EmployeesView() {
  const { allowed } = useRequireRole("ADMIN");
  const reduce = useReducedMotion();
  const searchParams = useSearchParams();
  const { get, update } = useUrlState();
  const f = useEmployeeFilters();
  const { actions, dialogs } = useEmployeeActions();

  const list = useEmployees({ ...f.api, page: f.page, pageSize: f.pageSize }, allowed);
  const counts = useEmployeeCounts({ search: f.api.search, role: f.api.role }, allowed);
  const listRef = useRef<HTMLDivElement>(null);

  const [inviting, setInviting] = useState(() => get("invite") === "1");
  const [highlightId, setHighlightId] = useState<string | null>(null);

  // Opened from a link: drop `invite` from the URL so Back or a refresh
  // doesn't open the dialog again.
  const inviteParam = get("invite");
  useEffect(() => {
    if (inviteParam) update({ invite: null });
  }, [inviteParam, update]);

  // "5 min ago" moves on by itself.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (!allowed) return null;

  const hrefWith = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString();
    return query ? `?${query}` : "?";
  };
  const scrollToList = () =>
    listRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });

  const data = list.data;
  const switching = list.isPlaceholderData && list.isFetching;
  const filtered = f.activeCount > 0;
  // Only the signed-in admin so far, and nothing filtering that.
  const justYou = !!data && !filtered && data.total === 1 && data.items[0]?.id === actions.meId;

  return (
    <Stagger className="flex flex-col gap-5">
      <StaggerItem>
        <PageHeader
          title="Employees"
          description="Add staff, decide what they can do, and control who can sign in."
          action={
            <Button onClick={() => setInviting(true)}>
              <UserPlus data-icon="inline-start" /> Add employee
            </Button>
          }
        />
      </StaggerItem>

      <StaggerItem>
        <EmployeesToolbar
          searchText={f.search.text}
          onSearchText={f.search.setText}
          filters={f.filters}
          onChange={f.setFilters}
          onClear={f.clearFilters}
          activeCount={f.activeCount}
          counts={counts.data}
        />
      </StaggerItem>

      <StaggerItem>
        <div ref={listRef} className="flex scroll-mt-4 flex-col gap-3">
          {/* Progress line while the next page or filter loads over this one. */}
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
            {list.isLoading ? (
              <motion.div key="loading" exit={{ opacity: 0 }} transition={{ duration: DURATION.fast }}>
                <EmployeesSkeleton />
              </motion.div>
            ) : list.isError && !data ? (
              <motion.div key="error">
                <EmployeesError
                  message={list.error instanceof ApiError ? list.error.message : undefined}
                  onRetry={() => void list.refetch()}
                  retrying={list.isFetching}
                />
              </motion.div>
            ) : !data || data.items.length === 0 ? (
              <motion.div key="empty">
                <EmployeesNoMatch search={f.api.search ?? ""} onClear={f.clearFilters} />
              </motion.div>
            ) : (
              <motion.div
                key="list"
                className="flex flex-col gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: switching ? 0.55 : 1 }}
                transition={{ duration: DURATION.fast }}
              >
                <EmployeesList
                  employees={data.items}
                  actions={actions}
                  openId={f.openId}
                  hrefFor={(id) => hrefWith({ employee: id })}
                  highlightId={highlightId}
                  now={now}
                />
                {justYou ? (
                  <EmployeesOnboarding onAdd={() => setInviting(true)} />
                ) : (
                  <ListPagination
                    page={f.page}
                    pageSize={f.pageSize}
                    total={data.total}
                    hrefFor={(p) => hrefWith({ page: p > 1 ? String(p) : null, employee: null })}
                    onPage={(p) => {
                      f.setPage(p);
                      scrollToList();
                    }}
                    onPageSize={f.setPageSize}
                    pageSizes={PAGE_SIZES}
                    sizeLabel="Employees per page"
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </StaggerItem>

      <EmployeeSheet
        id={f.openId}
        siblings={data?.items.map((e) => e.id) ?? []}
        onNavigate={f.openEmployee}
        actions={actions}
        now={now}
      />
      <InviteEmployeeDialog open={inviting} onOpenChange={setInviting} onInvited={(e) => setHighlightId(e.id)} />
      {dialogs}
    </Stagger>
  );
}
