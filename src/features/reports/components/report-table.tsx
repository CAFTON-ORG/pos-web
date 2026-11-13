import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatCell, type ColumnType, type ExportTable } from "../lib/report-export";

const NUMERIC: ColumnType[] = ["money", "number", "percent", "quantity"];
const isNumeric = (type?: ColumnType) => NUMERIC.includes(type ?? "text");

/**
 * A report table drawn from the same columns its export uses, so the screen
 * and the Excel, PDF and print match. From small tablets up it's a table with
 * a totals row; on phones each row becomes a card (first column as its title,
 * the rest as label and value), with the totals as a last card.
 *
 * `emphasis` bolds a row (a statement's subtotals and total).
 */
export function ReportTable<T>({
  table,
  rowKey,
  emphasis,
  className,
}: {
  table: ExportTable<T>;
  rowKey: (row: T, index: number) => string;
  emphasis?: (row: T) => boolean;
  className?: string;
}) {
  const [first, ...rest] = table.columns;
  const text = (row: T, column: (typeof table.columns)[number]) => {
    const value = formatCell(column.value(row), column.type);
    const unit = column.unit?.(row);
    return unit && value !== "—" ? `${value} ${unit}` : value;
  };

  return (
    <div className={className}>
      <Table className="hidden sm:table">
        <TableHeader>
          <TableRow>
            {table.columns.map((c) => (
              <TableHead key={c.header} className={cn(isNumeric(c.type) && "text-right")}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.rows.map((row, i) => (
            <TableRow key={rowKey(row, i)} className={cn(emphasis?.(row) && "font-semibold")}>
              {table.columns.map((c, j) => (
                <TableCell
                  key={c.header}
                  className={cn(
                    isNumeric(c.type) && "text-right tabular-nums",
                    j === 0 && "max-w-56 truncate font-medium",
                  )}
                >
                  {text(row, c)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {table.total && (
          <TableFooter>
            <TableRow>
              {table.total.map((v, j) => (
                <TableCell key={j} className={cn(isNumeric(table.columns[j]?.type) && "text-right tabular-nums")}>
                  {v === null || v === undefined ? "" : formatCell(v, j === 0 ? "text" : table.columns[j]?.type)}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>

      <ul className="flex flex-col gap-2 sm:hidden" aria-label={table.title}>
        {table.rows.map((row, i) => (
          <li key={rowKey(row, i)} className={cn("rounded-lg border p-3", emphasis?.(row) && "bg-muted/50")}>
            <p className={cn("text-sm", emphasis?.(row) ? "font-semibold" : "font-medium")}>{text(row, first)}</p>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {rest.map((c) => (
                <div key={c.header} className="contents">
                  <dt className="text-muted-foreground">{c.header}</dt>
                  <dd className="text-right tabular-nums">{text(row, c)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
        {table.total && (
          <li className="rounded-lg border bg-muted/50 p-3">
            <p className="text-sm font-semibold">{table.total[0] ?? "Total"}</p>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {rest.map((c, j) => {
                const v = table.total![j + 1];
                if (v === null || v === undefined) return null;
                return (
                  <div key={c.header} className="contents">
                    <dt className="text-muted-foreground">{c.header}</dt>
                    <dd className="text-right font-semibold tabular-nums">{formatCell(v, c.type)}</dd>
                  </div>
                );
              })}
            </dl>
          </li>
        )}
      </ul>
    </div>
  );
}
