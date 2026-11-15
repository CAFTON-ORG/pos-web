import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChartTile, SidebarTile, StylesTile, ThemeTile } from "./bento-tiles";
import { CustomizeLink } from "./customize-panel";
import { LandingRow, SectionHeading } from "./landing-frame";
import { LightDarkTile } from "./light-dark-tile";

function Tile({
  title,
  description,
  customize,
  className,
  children,
}: {
  title: string;
  description: string;
  /** An appearance setting: offer to set it for real in Customize. */
  customize?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article className={cn("flex min-w-0 flex-col gap-6 bg-background p-5 sm:p-6", className)}>
      {children}
      <div className="mt-auto flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-pretty text-muted-foreground">{description}</p>
        {customize && (
          <CustomizeLink className="mt-1 w-fit text-sm font-medium text-foreground underline-offset-4 hover:underline">
            Set it for this device in Customize
          </CustomizeLink>
        )}
      </div>
    </article>
  );
}

/**
 * The feature bento (#143), after tailwindcss.com's "Why Tailwind CSS?":
 * tiles of mixed sizes, hairlines between them, each a feature the app has
 * with a small demo. A tile's demo changes only that tile.
 */
export function FeatureBento() {
  return (
    <LandingRow
      id="customization"
      aria-labelledby="customization-title"
      className="scroll-mt-[64px]"
      innerClassName="flex flex-col gap-8 py-[48px] sm:py-[64px] lg:py-[72px]"
    >
      <SectionHeading id="customization-title" eyebrow="Make it yours" title="A workspace that works your way.">
        Every counter is set up differently, and so is everyone who works it. Here&apos;s what you can make your own, and
        what keeps a busy shift safe.
      </SectionHeading>

      <div className="grid gap-px overflow-hidden rounded-3xl border bg-border sm:grid-cols-2 lg:grid-cols-6">
        <Tile
          title="Light and dark"
          description="Drag the line. Every screen is drawn from the same colors in both modes, in your theme."
          className="sm:col-span-2 lg:col-span-4"
        >
          <LightDarkTile />
        </Tile>
        <Tile
          title="Eight styles"
          description="Corners, spacing and density, from boxy and dense for busy screens to soft and roomy."
          customize
          className="lg:col-span-2"
        >
          <StylesTile />
        </Tile>
        <Tile
          title="Your color"
          description="Buttons, switches and the page you're on take the theme's color."
          customize
          className="lg:col-span-2"
        >
          <ThemeTile />
        </Tile>
        <Tile
          title="Chart colors"
          description="Five colors for charts and reports: one set that tells categories apart, or shades of one hue."
          customize
          className="lg:col-span-2"
        >
          <ChartTile />
        </Tile>
        <Tile
          title="Menu on either side"
          description="Left or right, to suit how the screen faces the cashier. On phones it opens from that side."
          customize
          className="lg:col-span-2"
        >
          <SidebarTile />
        </Tile>
      </div>
    </LandingRow>
  );
}
