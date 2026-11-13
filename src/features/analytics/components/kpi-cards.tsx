"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight, Info, Minus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Pressable } from "@/components/shared/motion/pressable";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { percentChange } from "../lib/format";
import type { Metric } from "../types";
import { Sparkline } from "./sparkline";

/**
 * One stat tile: the number is the point, not a chart. With a `metric` it
 * shows the change against the period before; otherwise `footnote` says what
 * the number is (a stock count is "now", not "this week"). The whole tile
 * opens the list behind its number. A non-zero `tone` tints the icon only, so
 * the number stays neutral and a zero never looks alarming.
 */
export function KpiCard({
  label,
  icon: Icon,
  value,
  metric,
  format,
  decimals = 0,
  previousLabel,
  footnote,
  trend,
  href,
  linkLabel,
  note,
  tone,
}: {
  label: string;
  icon: LucideIcon;
  /** The figure when there's nothing to compare it with; else `metric.value`. */
  value?: number;
  metric?: Metric;
  format: (value: number) => string;
  decimals?: number;
  /** "yesterday", "previous 5 days": what `metric.previous` covers. */
  previousLabel?: string;
  footnote?: ReactNode;
  trend?: number[];
  href: string;
  linkLabel: string;
  note?: string;
  tone?: "warning" | "destructive";
}) {
  const figure = metric?.value ?? value ?? 0;

  return (
    <Pressable className="h-full">
      {/* The link is stretched over the whole tile (not wrapped around it), so
          the note's tooltip button can sit above it without nesting. */}
      <Card
        size="sm"
        className="relative h-full transition-shadow duration-200 hover:shadow-md has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/30"
      >
        <CardHeader>
          <CardDescription>{label}</CardDescription>
          {/* Proportional figures on a standalone number; tabular-nums only while it counts. */}
          <CardTitle className="text-2xl font-semibold">
            <AnimatedNumber value={figure} format={format} decimals={decimals} />
          </CardTitle>
          <CardAction>
            <Icon
              className={cn(
                "size-4 text-muted-foreground",
                figure > 0 && tone === "warning" && "text-warning",
                figure > 0 && tone === "destructive" && "text-destructive",
              )}
            />
          </CardAction>
        </CardHeader>
        {trend && trend.length > 1 && (
          <CardContent>
            <Sparkline values={trend} />
          </CardContent>
        )}
        <CardFooter className="mt-auto flex-wrap items-center gap-1 text-xs text-muted-foreground">
          {metric && (
            <>
              <Delta change={percentChange(metric.value, metric.previous)} />
              {previousLabel && <span>vs {previousLabel}</span>}
            </>
          )}
          {footnote && <span>{footnote}</span>}
          {note && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="About this number"
                    className="relative z-10 -my-1 text-muted-foreground"
                  />
                }
              >
                <Info />
              </TooltipTrigger>
              <TooltipContent>{note}</TooltipContent>
            </Tooltip>
          )}
        </CardFooter>
        <Link href={href} aria-label={linkLabel} className="absolute inset-0 rounded-[inherit] outline-none" />
      </Card>
    </Pressable>
  );
}

/** Direction is carried by the arrow and the sign, so color is never the only
 * cue. It pops in once the number has mostly counted, and again on change. */
function Delta({ change }: { change: number | null }) {
  if (change === null) return <span>No earlier data</span>;

  const rounded = Math.round(change * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;

  return (
    <motion.span
      key={rounded}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.45, duration: 0.3, ease: EASE }}
      className={cn(
        "flex items-center gap-0.5 font-medium",
        rounded > 0 && "text-success",
        rounded < 0 && "text-destructive",
      )}
    >
      <Icon className="size-3.5" />
      {rounded > 0 ? "+" : ""}
      {rounded.toFixed(1)}%
    </motion.span>
  );
}
