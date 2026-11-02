"use client";

import { motion } from "motion/react";
import { Ban, Receipt, ShoppingBasket, Undo2, Wallet, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Pressable } from "@/components/shared/motion/pressable";
import { Stagger, StaggerItem } from "@/components/shared/motion/stagger";
import { formatCentavos } from "@/features/products/lib/format";
import type { SalesFilterParams } from "@/features/register/services/sales.service";
import type { SaleStatus } from "@/features/register/types";
import { cn } from "@/lib/utils";
import { useSalesSummary } from "../hooks/use-sales";

const formatCount = (value: number) => Math.round(value).toLocaleString("en-PH");

/**
 * Totals for exactly what the list below shows. Numbers count up, then tween
 * when the filters change (the old ones stay, dimmed, until the new ones
 * land). Refunded and Voided narrow the list to those sales.
 */
export function SalesSummary({
  filters,
  status,
  onStatus,
}: {
  filters: SalesFilterParams;
  status: SaleStatus | null;
  onStatus: (status: SaleStatus | null) => void;
}) {
  const { data, isLoading, isError, isPlaceholderData } = useSalesSummary(filters);

  if (isError) return null;
  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-busy aria-label="Loading totals">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-21" />
        ))}
      </div>
    );
  }

  const toggle = (next: SaleStatus) => onStatus(status === next ? null : next);

  return (
    <motion.div animate={{ opacity: isPlaceholderData ? 0.55 : 1 }} transition={{ duration: 0.2 }}>
      <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-5" childDelay={0.05}>
        <Tile label="Net sales" icon={Wallet} value={data.net} format={formatCentavos} />
        <Tile label="Sales" icon={Receipt} value={data.sales} format={formatCount} />
        <Tile label="Average sale" icon={ShoppingBasket} value={data.average} format={formatCentavos} />
        <Tile
          label="Refunded"
          icon={Undo2}
          value={data.refunded}
          format={formatCentavos}

          note={`${formatCount(data.refunds)} ${data.refunds === 1 ? "refund" : "refunds"}`}
          active={status === "REFUNDED"}
          onClick={() => toggle("REFUNDED")}
          actionLabel="Show refunded sales"
        />
        <Tile
          label="Voided"
          icon={Ban}
          value={data.voided}
          format={formatCount}
          note={data.voided ? formatCentavos(data.voidedTotal) : "None"}
          active={status === "VOIDED"}
          onClick={() => toggle("VOIDED")}
          actionLabel="Show voided sales"
          className="col-span-2 lg:col-span-1"
        />
      </Stagger>
    </motion.div>
  );
}

function Tile({
  label,
  icon: Icon,
  value,
  format,
  decimals,
  note,
  active = false,
  onClick,
  actionLabel,
  className,
}: {
  label: string;
  icon: LucideIcon;
  value: number;
  format: (value: number) => string;
  decimals?: number;
  note?: string;
  active?: boolean;
  onClick?: () => void;
  actionLabel?: string;
  className?: string;
}) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        {label}
        <Icon className="size-3.5" />
      </span>
      <AnimatedNumber
        value={value}
        format={format}
        decimals={decimals ?? 0}
        className="text-xl font-semibold"
      />
      {note && <span className="text-xs text-muted-foreground">{note}</span>}
    </>
  );
  const box = cn(
    "flex h-full w-full flex-col gap-1 rounded-2xl border bg-card p-3 text-left",
    active && "border-ring bg-muted",
  );

  return (
    <StaggerItem className={className}>
      {onClick ? (
        <Pressable className="h-full">
          {/* A toggle: pressing it again clears the filter. */}
          <Button
            variant="outline"
            aria-pressed={active}
            title={actionLabel}
            onClick={onClick}
            className={cn(box, "h-auto items-stretch justify-start font-normal whitespace-normal hover:bg-muted/60")}
          >
            {body}
          </Button>
        </Pressable>
      ) : (
        <div className={box}>{body}</div>
      )}
    </StaggerItem>
  );
}
