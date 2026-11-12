import { CircleSlash, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MOVEMENT_LABELS, type CatalogStatus, type StockMovementType } from "../types";

/** Out and low carry an icon as well as a color, so color is never the only cue. */
export function StockStatusBadge({ isOut, isLow }: { isOut: boolean; isLow: boolean }) {
  if (isOut)
    return (
      <Badge variant="destructive">
        <CircleSlash data-icon="inline-start" />
        Out of stock
      </Badge>
    );
  if (isLow)
    return (
      <Badge variant="outline">
        <TriangleAlert data-icon="inline-start" />
        Low stock
      </Badge>
    );
  return <Badge variant="secondary">In stock</Badge>;
}

export function ProductStatusBadge({ status }: { status: CatalogStatus }) {
  return status === "ARCHIVED" ? <Badge variant="outline">Archived</Badge> : <Badge variant="secondary">Active</Badge>;
}

export function MovementTypeBadge({ type }: { type: StockMovementType }) {
  const variant =
    type === "WASTE"
      ? "destructive"
      : type === "RESTOCK" || type === "RECEIPT" || type === "INITIAL"
        ? "secondary"
        : "outline";
  return <Badge variant={variant}>{MOVEMENT_LABELS[type]}</Badge>;
}
