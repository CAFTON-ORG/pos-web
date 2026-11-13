/**
 * The shared export: a report described once, as tables of typed columns,
 * then written to Excel or laid out for print / PDF. Every report page and the
 * lists that export build one of these from the same rows + totals the API
 * returned, so an export always matches the screen.
 *
 * Money is centavos, percentages 0–100 and quantities strings ("1.500"), as
 * the API gives them; each format turns them into what it needs.
 */

export type ColumnType = "text" | "money" | "number" | "percent" | "quantity" | "date" | "datetime" | "month";

export type Cell = string | number | null | undefined;

export type ExportColumn<T> = {
  header: string;
  type?: ColumnType;
  value: (row: T) => Cell;
  /** Shown after a quantity in print ("kg"); Excel keeps the number alone. */
  unit?: (row: T) => string;
};

export type ExportTable<T = never> = {
  /** A heading over the table, when a report has more than one. */
  title?: string;
  columns: ExportColumn<T>[];
  rows: T[];
  /** A totals row, one value per column (null leaves the cell empty). */
  total?: Cell[];
};

export type ReportExport = {
  /** "Sales by product": the file name and print title start from it. */
  title: string;
  /** The one-line summary under the title, as the report card says it. */
  summary?: string;
  // Each table keeps its own row type; the writers only read rows through its columns.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tables: ExportTable<any>[];
  /** Footnotes: what's left out and why ("3 items sold without a cost aren't counted"). */
  notes?: string[];
  /** Wide tables print sideways. Left out: landscape past six columns. */
  orientation?: "portrait" | "landscape";
};

/** What the printout and the spreadsheet say the report covers ("Period: This month"). */
export type ExportFilter = { label: string; value: string };

/** Who made it and for which store: the header of every export. */
export type ExportMeta = { storeName: string; logoUrl?: string | null; generatedBy?: string; generatedAt: Date };

/** A table helper that keeps the row type checked against its columns. */
export function table<T>(t: ExportTable<T>): ExportTable<T> {
  return t;
}

export function orientationOf(report: ReportExport) {
  return report.orientation ?? (Math.max(...report.tables.map((t) => t.columns.length)) > 6 ? "landscape" : "portrait");
}

const PESO = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

/** "Mar 2026" for "2026-03" (or a date in that month). */
export const monthLabel = (month: string) =>
  new Date(`${month.slice(0, 7)}-01T00:00:00`).toLocaleDateString("en-PH", { month: "short", year: "numeric" });

/** A cell as text, the way the screen shows it: for print. */
export function formatCell(value: Cell, type: ColumnType = "text") {
  if (value === null || value === undefined || value === "") return "—";
  switch (type) {
    case "money":
      return PESO.format(Number(value) / 100);
    case "number":
      return Number(value).toLocaleString("en-PH");
    case "percent":
      return `${Number(value).toLocaleString("en-PH", { maximumFractionDigits: 2 })}%`;
    case "date":
      return new Date(value).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
    case "datetime":
      return new Date(value).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
    case "month":
      return monthLabel(String(value));
    default:
      return String(value);
  }
}

/** "sales-by-product-2026-11-13.xlsx": the title, dashed, and today's date. */
export function fileNameOf(title: string, extension: string, at = new Date()) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "report"}-${at.toLocaleDateString("en-CA")}.${extension}`;
}

// Excel number formats: pesos with the sign, thousands separators, two decimals; negatives with a minus.
const EXCEL_FORMAT: Partial<Record<ColumnType, string>> = {
  money: '"₱"#,##0.00;-"₱"#,##0.00',
  number: "#,##0",
  percent: "0.00%",
  quantity: "#,##0.###",
  date: "mmm d, yyyy",
  datetime: "mmm d, yyyy h:mm AM/PM",
};

/** One spreadsheet cell: money and percentages as numbers with a format, never text. */
function excelCell(value: Cell, type: ColumnType = "text", bold = false) {
  const weight = bold ? ({ fontWeight: "bold" } as const) : {};
  if (value === null || value === undefined || value === "") return null;
  switch (type) {
    case "money":
      return { value: Number(value) / 100, type: Number, format: EXCEL_FORMAT.money, ...weight };
    case "percent":
      return { value: Number(value) / 100, type: Number, format: EXCEL_FORMAT.percent, ...weight };
    case "number":
    case "quantity": {
      const n = Number(value);
      return Number.isFinite(n)
        ? { value: n, type: Number, format: EXCEL_FORMAT[type], ...weight }
        : { value: String(value), type: String, ...weight };
    }
    case "date":
    case "datetime":
      return { value: new Date(value), type: Date, format: EXCEL_FORMAT[type], ...weight };
    case "month":
      return { value: monthLabel(String(value)), type: String, ...weight };
    default:
      return { value: String(value), type: String, ...weight };
  }
}

/** Sheet names: at most 31 characters, none of []:*?/\, and unique. */
function sheetNames(report: ReportExport) {
  const used = new Set<string>();
  return report.tables.map((t, i) => {
    const base = (t.title ?? (report.tables.length > 1 ? `Table ${i + 1}` : report.title))
      .replace(/[[\]:*?/\\]/g, " ")
      .slice(0, 28)
      .trim();
    let name = base || `Sheet ${i + 1}`;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base.slice(0, 26)} ${n}`;
    used.add(name.toLowerCase());
    return name;
  });
}

/**
 * Downloads the report as an .xlsx: one sheet per table, each with the
 * report's header (store, title, filters, who made it and when) above the
 * column headings, then the rows and the totals row in bold.
 */
export async function downloadExcel(report: ReportExport, filters: ExportFilter[], meta: ExportMeta) {
  // Loaded only when someone exports: it isn't needed to show a report.
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const names = sheetNames(report);
  const header = [
    [{ value: report.title, type: String, fontWeight: "bold" as const, fontSize: 14 }],
    [{ value: meta.storeName, type: String }],
    ...filters.map((f) => [{ value: `${f.label}: ${f.value}`, type: String }]),
    [
      {
        value: `Generated ${meta.generatedAt.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}${
          meta.generatedBy ? ` by ${meta.generatedBy}` : ""
        }`,
        type: String,
      },
    ],
    ...(report.summary ? [[{ value: report.summary, type: String }]] : []),
  ];

  const sheets = report.tables.map((t, i) => {
    const headings = t.columns.map((c) => ({
      value: c.header,
      type: String,
      fontWeight: "bold" as const,
      align: c.type && c.type !== "text" && c.type !== "month" ? ("right" as const) : undefined,
      borderStyle: "thin" as const,
      bottomBorderStyle: "thin" as const,
    }));
    const rows = t.rows.map((row) => t.columns.map((c) => excelCell(c.value(row), c.type)));
    const total = t.total ? [t.total.map((v, j) => excelCell(v, t.columns[j]?.type, true))] : [];
    const notes = i === report.tables.length - 1 && report.notes?.length ? [[], ...report.notes.map((n) => [n])] : [];
    const data = [
      ...header,
      [],
      ...(t.title ? [[{ value: t.title, type: String, fontWeight: "bold" as const }]] : []),
      headings,
      ...rows,
      ...total,
      ...notes,
    ];
    return {
      data: data as never,
      sheet: names[i],
      columns: t.columns.map((c) => ({ width: c.type === "text" || !c.type ? 28 : 16 })),
    };
  });
  await writeXlsxFile(sheets).toFile(fileNameOf(report.title, "xlsx", meta.generatedAt));
}
