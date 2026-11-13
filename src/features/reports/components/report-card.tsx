"use client";

import type { ReactNode } from "react";
import { ChartColumn } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RecordsEmpty } from "@/components/shared/records/records-results";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { ReportExport } from "../lib/report-export";
import { ExportMenu } from "./export-menu";

/**
 * A report's frame, for every report page: title, a one-line summary from its
 * totals, and loading, error and empty states. With `exportAs`, the header
 * gets the shared Export menu (Excel, PDF, Print) for what's on screen.
 */
export function ReportCard<T>({
  title,
  description,
  query,
  summary,
  empty,
  emptyText = "Nothing to report for these filters.",
  exportAs,
  children,
}: {
  title: string;
  description: string;
  query: {
    data?: T;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    isPlaceholderData: boolean;
    isFetching: boolean;
  };
  summary: (data: T) => string;
  empty: (data: T) => boolean;
  emptyText?: string;
  /** What the export holds: the same rows and totals, as tables. */
  exportAs?: (data: T) => ReportExport;
  children: (data: T) => ReactNode;
}) {
  const data = query.data;
  const ready = !!data && !query.isError && !empty(data);
  return (
    <Card className={cn(query.isPlaceholderData && query.isFetching && "opacity-60 transition-opacity")}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{data ? summary(data) : description}</CardDescription>
        {exportAs && (
          <CardAction>
            <ExportMenu
              disabled={!ready || query.isFetching}
              report={() => (data ? { summary: summary(data), ...exportAs(data) } : null)}
            />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className="flex flex-col gap-2" aria-busy aria-label={`Loading ${title}`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        ) : query.isError || !data ? (
          <p className="text-sm text-destructive">
            {query.error instanceof ApiError ? query.error.message : "Couldn't load this report. Try again."}
          </p>
        ) : empty(data) ? (
          <RecordsEmpty icon={<ChartColumn />} title="Nothing here" description={emptyText} />
        ) : (
          children(data)
        )}
      </CardContent>
    </Card>
  );
}
