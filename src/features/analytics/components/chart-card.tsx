"use client";

import { useState, type ReactNode } from "react";
import { ChartColumn, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type ChartTable = {
  columns: { header: string; numeric?: boolean }[];
  rows: { key: string; cells: ReactNode[] }[];
};

/** A chart with a one-click table view of the same numbers — so no value is
 * only reachable by hovering, and every figure can be read without color. */
export function ChartCard({
  title,
  description,
  table,
  className,
  children,
}: {
  title: string;
  description: ReactNode;
  table: ChartTable;
  className?: string;
  children: ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={showTable}
            onClick={() => setShowTable((v) => !v)}
            className="text-muted-foreground"
          >
            {showTable ? <ChartColumn className="size-4" /> : <Table2 className="size-4" />}
            {showTable ? "Chart" : "Table"}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {showTable ? (
          <div className="max-h-64 overflow-y-auto rounded-xl border">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  {table.columns.map((column) => (
                    <TableHead key={column.header} className={cn("text-xs", column.numeric && "text-right")}>
                      {column.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((row) => (
                  <TableRow key={row.key}>
                    {row.cells.map((cell, i) => (
                      <TableCell key={i} className={cn(table.columns[i]?.numeric && "text-right tabular-nums")}>
                        {cell}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}

/** One tooltip row: label in muted ink, value in primary ink. Text never takes the series color. */
export function TooltipValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-medium text-foreground tabular-nums">{value}</span>
    </div>
  );
}
