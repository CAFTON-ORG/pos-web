import type { ComponentProps, ReactNode } from "react";
import Image, { getImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { PHONE_MEDIA, TABLET_MEDIA, type DeviceShots, type Screenshot } from "../lib/screenshots";

/**
 * The landing page's frame (the "shop by day / shop at night" redesign): one
 * centred column on a calm ground, panels with a soft top-to-bottom wash,
 * cards that float over them, and a quiet capitals label over each headline.
 * Everything is drawn with theme tokens and the page's own `landing-*`
 * tokens (globals.css), so it follows the mode and whatever is picked in
 * Customize.
 *
 * Widths, gutters and section padding are in px, not rem: a bigger text size
 * grows the type but never moves the column, so a control stays under the
 * pointer while Customize changes it.
 */

/** The page's column: 1200 px with its gutters, 20 px a side on a phone and 40 px from a tablet up. */
export const COLUMN = "mx-auto w-full max-w-[1200px] px-[20px] sm:px-[40px]";

/** A section's padding top and bottom. */
export const SECTION_Y = "py-[44px] lg:py-[46px]";

/** Kept for the pages that share the header and footer (legal, contact): the side padding around the column. */
export const GUTTER = "px-[16px] sm:px-[24px]";

/** How far the sticky header reaches down the screen once the page has scrolled, in px (its bar and the gap above it). */
export const HEADER_HEIGHT = 72;

/** Sections jumped to stop clear of the sticky header. */
export const SCROLL_MARGIN = "scroll-mt-[88px]";

/** The two-part rows (text beside a picture): one column on a phone, then 5 : 6 side by side, wider apart from lg. */
export const SPLIT =
  "grid grid-cols-1 items-center gap-[36px] sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-[44px] lg:gap-[88px]";

/** The same row with the picture first (6 : 5). */
export const SPLIT_REVERSED =
  "grid grid-cols-1 items-center gap-[36px] sm:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] sm:gap-[44px] lg:gap-[88px]";

/** A row's text column: centred on a phone, on the left from sm. */
export const SPLIT_TEXT = "flex flex-col items-center gap-5 text-center sm:items-start sm:text-left";

/** A headline: the heading font, medium, tightly set. */
export const HEADLINE =
  "font-heading text-[32px] leading-[1.12] font-medium tracking-[-1.2px] text-balance sm:text-[36px] lg:text-[46px]";

/** The small capitals label over a headline ("How it works together"). */
export const EYEBROW = "text-xs tracking-[1.6px] text-muted-foreground uppercase";

/** A lead paragraph under a headline. */
export const LEAD = "text-[17px] leading-relaxed text-pretty text-muted-foreground";

/** A panel: a card washed from the card color down to the page's panel tone. */
export const PANEL = "rounded-2xl border border-border bg-linear-to-b from-card to-landing-panel";

/** A card floating over a panel or picture, with a long soft shadow. */
export const FLOAT = "rounded-xl border border-input bg-landing-float shadow-[0_24px_60px_var(--landing-float-shade)]";

/** The square tile behind an icon or a step number. */
export const ICON_TILE =
  "grid size-10 flex-none place-items-center rounded-[10px] border border-border bg-secondary text-foreground";

/** A pill-shaped call to action, with its glow. */
export const PILL =
  "h-11 rounded-full px-[22px] text-[15px] font-medium shadow-[0_8px_22px_var(--landing-glow)] hover:bg-primary/90";

/** The quiet pill beside it ("See the Register", "Sign in"). */
export const PILL_QUIET =
  "h-11 rounded-full border-transparent bg-card/60 px-[22px] text-[15px] font-medium text-foreground shadow-none ring-1 ring-input ring-inset hover:bg-card";

/** A soft round glow behind a picture: `HALO` the brighter, `HAZE` the wider. Give it a size and place. */
export const HALO = "pointer-events-none bg-[radial-gradient(closest-side,var(--landing-halo),transparent)]";
export const HAZE = "pointer-events-none bg-[radial-gradient(closest-side,var(--landing-haze),transparent)]";

/**
 * One section of the page: the column, padded. With an `id` it's a place the
 * header and footer link to, and it takes focus when jumped to.
 */
export function LandingSection({
  className,
  innerClassName,
  children,
  ...props
}: ComponentProps<"section"> & { innerClassName?: string }) {
  return (
    <section
      tabIndex={props.id ? -1 : undefined}
      className={cn("outline-none", SECTION_Y, SCROLL_MARGIN, className)}
      {...props}
    >
      <div className={cn(COLUMN, innerClassName)}>{children}</div>
    </section>
  );
}

/** A section's small capitals label above its heading. */
export function Eyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn(EYEBROW, className)}>{children}</p>;
}

/** A section's headline. `as` picks the level (h2 by default); `id` lets the section be labelled by it. */
export function SectionTitle({
  id,
  as: Tag = "h2",
  className,
  children,
}: {
  id?: string;
  as?: "h2" | "h3";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag id={id} className={cn(HEADLINE, className)}>
      {children}
    </Tag>
  );
}

/**
 * A screenshot of the app. Sized by its className; the file's own size reserves the space.
 *
 * Given `DeviceShots`, it's a `<picture>` that loads only the version for this
 * screen (phone, tablet or desktop, see `PHONE_MEDIA` and `TABLET_MEDIA`). Each
 * `<source>` carries its file's size, so the browser reserves the right shape
 * for whichever loads. `preload` then asks for the image early and eagerly
 * rather than adding one `<link>` preload, which could only name one version.
 */
export function Shot({
  shot,
  className,
  sizes,
  preload,
}: {
  shot: Screenshot | DeviceShots;
  className?: string;
  sizes: string;
  preload?: boolean;
}) {
  if ("src" in shot) {
    return (
      <Image
        src={shot.src}
        alt={shot.alt}
        width={shot.width}
        height={shot.height}
        sizes={sizes}
        preload={preload}
        className={cn("block", className)}
      />
    );
  }

  const imageProps = (file: Screenshot) =>
    getImageProps({
      src: file.src,
      alt: shot.alt,
      width: file.width,
      height: file.height,
      sizes,
      ...(preload ? { loading: "eager", fetchPriority: "high" } : {}),
    }).props;

  const { srcSet: desktopSrcSet, ...img } = imageProps(shot.desktop);
  const sources = [
    { media: PHONE_MEDIA, file: shot.phone },
    { media: TABLET_MEDIA, file: shot.tablet },
  ].flatMap(({ media, file }) => (file ? [{ media, ...imageProps(file) }] : []));

  return (
    <picture className="contents">
      {sources.map(({ media, srcSet, width, height }) => (
        <source key={media} media={media} srcSet={srcSet} sizes={sizes} width={width} height={height} />
      ))}
      {/* getImageProps gives next/image's optimized srcSet; a <picture> needs the plain element to switch files. */}
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps in the spread */}
      <img {...img} srcSet={desktopSrcSet} className={cn("block", className)} />
    </picture>
  );
}
