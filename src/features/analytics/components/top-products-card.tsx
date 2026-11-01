"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/constants/routes";
import { EASE, SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { formatCount, formatPeso } from "../lib/format";
import type { TopProduct } from "../types";

const MotionTableRow = motion.create(TableRow);

/** A ranked table — the numbers are the point, with a thin bar for quick
 * comparison. Rows are keyed by product, so when a new period reorders the
 * ranking they glide to their new places instead of jumping. */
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
              <MotionTableRow
                key={product.name}
                layout="position"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE, delay: 0.1 + i * 0.05 } }}
                transition={{ layout: SPRING }}
              >
                <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                <TableCell className="max-w-56">
                  <Link
                    href={`${ROUTES.products}?q=${encodeURIComponent(product.name)}`}
                    className="block truncate rounded-sm font-medium underline-offset-4 hover:underline"
                  >
                    {product.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {product.category}
                    {/* "Sold" has its own column from sm up; on phones it rides here. */}
                    <span className="sm:hidden"> · {formatCount(product.quantity)} sold</span>
                  </p>
                  {/* Full-width bar scaled to its share: a transform, not a width. */}
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full w-full rounded-full bg-chart-1"
                      style={{ originX: 0 }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: product.revenue / max }}
                      transition={{ duration: 0.7, ease: EASE, delay: 0.2 + i * 0.05 }}
                    />
                  </div>
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  {formatCount(product.quantity)}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">{formatPeso(product.revenue)}</TableCell>
              </MotionTableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
