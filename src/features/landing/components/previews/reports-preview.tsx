import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ReportTable } from "@/features/reports/components/report-table";
import { formatCell, type ExportTable } from "@/features/reports/lib/report-export";
import { SALES_BY_PRODUCT, type SampleReportRow } from "../../lib/sample-cafe";

const TABLE: ExportTable<SampleReportRow> = {
  columns: [
    { header: "Product", value: (r) => r.product },
    { header: "Category", value: (r) => r.category },
    { header: "Qty sold", type: "number", value: (r) => r.quantity },
    { header: "Sales", type: "money", value: (r) => r.sales },
  ],
  rows: SALES_BY_PRODUCT,
  total: [
    "Total",
    null,
    SALES_BY_PRODUCT.reduce((sum, r) => sum + r.quantity, 0),
    SALES_BY_PRODUCT.reduce((sum, r) => sum + r.sales, 0),
  ],
};

/**
 * Sales by product (#146), drawn by the reports' own `ReportTable` from the
 * same kind of columns an export uses, so it looks as the app's does (a
 * table, or a card per row on a narrow screen).
 */
export function ReportsPreview() {
  const items = TABLE.total?.[2];
  const sales = TABLE.total?.[3];
  return (
    <div className="p-4">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Sales by product</CardTitle>
          <CardDescription>
            Today: {formatCell(items, "number")} items, {formatCell(sales, "money")} in sales.
          </CardDescription>
          <CardAction>
            <Button variant="outline" size="sm">
              <Download data-icon="inline-start" />
              Export
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <ReportTable table={TABLE} rowKey={(r) => r.product} />
        </CardContent>
      </Card>
    </div>
  );
}
