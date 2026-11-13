import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  formatCell,
  orientationOf,
  type ColumnType,
  type ExportFilter,
  type ExportMeta,
  type ReportExport,
} from "../lib/report-export";

const RIGHT: ColumnType[] = ["money", "number", "percent", "quantity"];

/**
 * A report laid out for paper: the store's name and logo, the report's name,
 * the filters it covers and who printed it when, then its tables with their
 * totals. Rendered straight under <body> only while printing; the print
 * stylesheet (globals.css, `.report-print`) hides the app and prints this on
 * white, A4 or Letter, sideways when the tables are wide.
 */
export function PrintReport({
  report,
  filters,
  meta,
}: {
  report: ReportExport;
  filters: ExportFilter[];
  meta: ExportMeta;
}) {
  const orientation = orientationOf(report);
  return (
    <div className="report-print">
      <style>{`@page { size: ${orientation}; margin: 12mm; }`}</style>
      <header className="mb-4 flex items-start justify-between gap-4 border-b pb-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs text-muted-foreground">{meta.storeName}</p>
          <h1 className="text-xl font-semibold">{report.title}</h1>
          {filters.length > 0 && <p className="text-xs">{filters.map((f) => `${f.label}: ${f.value}`).join(" · ")}</p>}
          <p className="text-xs text-muted-foreground">
            Generated {meta.generatedAt.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
            {meta.generatedBy && ` by ${meta.generatedBy}`}
          </p>
        </div>
        {meta.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- printed as is; the store's own uploaded logo
          <img src={meta.logoUrl} alt="" className="max-h-14 max-w-32 object-contain" />
        )}
      </header>

      {report.summary && <p className="mb-3 text-sm">{report.summary}</p>}

      {report.tables.map((t, i) => (
        <section key={i} className="mb-5 break-inside-auto">
          {t.title && <h2 className="mb-1.5 text-sm font-semibold">{t.title}</h2>}
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                {t.columns.map((c) => (
                  <TableHead
                    key={c.header}
                    className={cn("h-7 px-1.5", RIGHT.includes(c.type ?? "text") && "text-right")}
                  >
                    {c.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {t.rows.map((row, r) => (
                <TableRow key={r} className="break-inside-avoid">
                  {t.columns.map((c) => {
                    const text = formatCell(c.value(row), c.type);
                    const unit = c.unit?.(row);
                    return (
                      <TableCell
                        key={c.header}
                        className={cn(
                          "px-1.5 py-1 whitespace-normal",
                          RIGHT.includes(c.type ?? "text") && "text-right tabular-nums",
                        )}
                      >
                        {unit && text !== "—" ? `${text} ${unit}` : text}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
            {t.total && (
              <TableFooter>
                <TableRow>
                  {t.total.map((v, j) => (
                    <TableCell
                      key={j}
                      className={cn(
                        "px-1.5 py-1 font-semibold",
                        RIGHT.includes(t.columns[j]?.type ?? "text") && "text-right tabular-nums",
                      )}
                    >
                      {v === null || v === undefined ? "" : formatCell(v, j === 0 ? "text" : t.columns[j]?.type)}
                    </TableCell>
                  ))}
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </section>
      ))}

      {report.notes?.map((note) => (
        <p key={note} className="text-xs text-muted-foreground">
          {note}
        </p>
      ))}
    </div>
  );
}
