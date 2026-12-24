import type { ComponentProps, ReactNode } from "react";
import Image, { getImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { PHONE_MEDIA, TABLET_MEDIA, type DeviceShots, type Screenshot } from "../lib/screenshots";

/**
 * The landing page's frame: floating, softly shadowed cards on a muted
 * ground, around one centred column. Everything is drawn with theme tokens,
 * so the page follows the device's appearance and whatever is picked in
 * Customize (mode, colors, fonts, text size), as the app does.
 *
 * Widths, gutters and section padding are in px, not rem: a bigger text size
 * grows the type but never moves the column, so a control stays under the
 * pointer while Customize changes it.
 */

/** The page's column width. */
export const COLUMN = "max-w-[1200px]";

/** The side padding around the column. */
export const GUTTER = "px-[16px] sm:px-[24px]";

/** How far the floating header reaches down the screen, in px: sections jumped to stop below it. */
export const HEADER_HEIGHT = 96;

/** Keeps a jumped-to section clear of the floating header: `HEADER_HEIGHT` as a scroll margin. */
export const SCROLL_MARGIN = "scroll-mt-[96px]";

/**
 * A card floating on the page's ground. Below md the blur is dropped: there's
 * only the flat ground behind a card, so it looks the same, and phones don't
 * redraw a blur for every card that moves in as the page scrolls.
 */
export const SURFACE =
  "border border-border/60 bg-card/80 shadow-xl shadow-shade/5 backdrop-blur-sm max-md:backdrop-blur-none";

/** A small label in capitals, for a card's number and name ("01 · Register"). */
export const MONO_LABEL = "font-mono text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase";

/**
 * One section of the page: the column, padded. Its parts bring their own
 * scroll entrances (`Reveal`, `RevealGroup`), so a heading and the cards
 * under it come in as each reaches the screen rather than all at once. With
 * an `id` it's a place the header and footer link to: it stops clear of the
 * floating header (`scroll-mt`, the header's height) and takes focus when
 * jumped to.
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
      className={cn("flex justify-center pt-[56px] pb-[24px] outline-none", GUTTER, SCROLL_MARGIN, className)}
      {...props}
    >
      <div className={cn("w-full", COLUMN, innerClassName)}>{children}</div>
    </section>
  );
}

/** A section's small rounded label above its heading ("How it works together"). */
export function Eyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <p
      className={cn(
        "inline-block w-fit rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold tracking-[0.06em] text-primary uppercase shadow-xs",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** A section's headline. `id` lets the section be labelled by it. */
export function SectionTitle({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <h2
      id={id}
      className={cn(
        "text-[34px] leading-[1.05] font-bold tracking-tight text-balance sm:text-[44px] lg:text-[52px]",
        className,
      )}
    >
      {children}
    </h2>
  );
}

/** A card's headline, a step down from a section's. */
export const STORY_TITLE = "text-[32px] leading-[1.05] font-bold tracking-tight text-balance lg:text-[46px]";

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
