import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The landing page's frame (#137), after tailwindcss.com: every section is a
 * full-width row with a hairline rule under it, and its content sits in one
 * centred column with hairline sides. Outside the column, on wide screens, the
 * gutters show faint diagonal stripes.
 *
 * Widths and gutters are in px, not rem: changing the text size (Customize,
 * the accessibility try-on) grows the type inside but never moves the column,
 * so a control stays under the pointer while it's being used.
 */

/** The page's column width, in px. */
export const COLUMN = "max-w-[1200px]";

/** The side padding inside the column. */
export const GUTTER = "px-[16px] sm:px-[24px] lg:px-[40px]";

/** Diagonal hairlines in the border color, for the gutters beside the column. */
export const STRIPES =
  "bg-[repeating-linear-gradient(315deg,var(--border)_0,var(--border)_1px,transparent_0,transparent_50%)] [background-size:10px_10px]";

/** One full-width row: a rule along the bottom, the column in the middle. */
export function LandingRow({
  className,
  innerClassName,
  children,
  ...props
}: ComponentProps<"section"> & { innerClassName?: string }) {
  return (
    <section className={cn("border-b", className)} {...props}>
      <div className={cn("mx-auto bg-background min-[1200px]:border-x", COLUMN, GUTTER, innerClassName)}>
        {children}
      </div>
    </section>
  );
}

/**
 * A section's heading, as on tailwindcss.com: a small eyebrow above a large
 * headline, then a sentence or two. `id` goes on the headline so the section
 * can be labelled by it.
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
  align = "start",
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  align?: "start" | "center";
}) {
  return (
    <div className={cn("flex max-w-3xl flex-col gap-4", align === "center" && "mx-auto items-center text-center")}>
      <p className="font-mono text-xs font-medium tracking-widest text-muted-foreground uppercase">{eyebrow}</p>
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {children && <div className="max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">{children}</div>}
    </div>
  );
}
