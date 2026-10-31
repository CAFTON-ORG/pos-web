import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatCount, formatPeso } from "../lib/format";
import type { TopProduct } from "../types";

/** A ranked table — the numbers are the point, with a thin bar for quick comparison. */
export function TopProductsCard({ products, className }: { products: TopProduct[]; className?: string }) {
  const max = Math.max(...products.map((p) => p.revenue), 1);

  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>Top products</CardTitle>
        <CardDescription>By sales in this period.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8 text-xs">#</TableHead>
              <TableHead className="text-xs">Product</TableHead>
              <TableHead className="hidden text-right text-xs sm:table-cell">Sold</TableHead>
              <TableHead className="text-right text-xs">Sales</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                  No sales in this period yet.
                </TableCell>
              </TableRow>
            )}
            {products.map((product, i) => (
              <TableRow key={product.name}>
                <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                <TableCell className="max-w-56">
                  <p className="truncate font-medium">{product.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {product.category}
                    {/* "Sold" has its own column from sm up; on phones it rides here. */}
                    <span className="sm:hidden"> · {formatCount(product.quantity)} sold</span>
                  </p>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-chart-1"
                      style={{ width: `${(product.revenue / max) * 100}%` }}
                    />
                  </div>
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {formatCount(product.quantity)}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatPeso(product.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
