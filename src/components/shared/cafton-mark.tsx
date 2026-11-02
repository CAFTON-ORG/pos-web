import { cn } from "@/lib/utils";

type CaftonMarkProps = {
  /** Build the mark from its three triangles (the splash screen). */
  animated?: boolean;
  className?: string;
  /** Fill of the small triangle's cut-out: must match whatever the mark sits on. */
  surfaceClassName?: string;
};

const VIEW_BOX = "96 80 208 236";

/**
 * The Cafton mark drawn as vectors, traced from `public/cafton-logo.png`, so
 * its three triangles can move on their own (a PNG can't be taken apart).
 * Everywhere the logo just needs to be shown, use `CaftonLogo` (the PNG).
 *
 * - Top and bottom: two large right-pointing triangles, stacked.
 * - Left: a smaller outlined triangle laid over them. Its inside is the
 *   surface color, which cuts the notch between the two, and it holds a
 *   small solid triangle.
 *
 * Colors come from tokens: the mark is `foreground` on `background`, so it
 * follows light/dark and the appearance settings.
 */
export function CaftonMark({ animated = false, className, surfaceClassName = "fill-background" }: CaftonMarkProps) {
  const top = <polygon points="168,85 298,160 168,235" />;
  const bottom = <polygon points="168,160 298,235 168,310" />;
  const left = (
    <>
      <polygon points="102,125 227.6,197.5 102,270" strokeWidth={4} className={cn("stroke-foreground", surfaceClassName)} />
      <polygon points="102,125 165,197.5 102,270" />
    </>
  );

  if (!animated) {
    return (
      <svg viewBox={VIEW_BOX} role="img" aria-label="Cafton POS" className={cn("aspect-208/236 fill-foreground", className)}>
        {top}
        {bottom}
        {left}
      </svg>
    );
  }

  // Animated: each triangle is its own <svg> layer, stacked. Moving whole
  // <svg> boxes (transform + opacity) runs on the compositor, so the build
  // stays smooth while the main thread is busy starting the app; moving
  // shapes inside one <svg> would repaint on the main thread every frame.
  const layer = "absolute inset-0 size-full fill-foreground";
  return (
    <div role="img" aria-label="Cafton POS" className={cn("cafton-mark relative aspect-208/236", className)}>
      <svg viewBox={VIEW_BOX} aria-hidden className={cn("cafton-mark-top", layer)}>
        {top}
      </svg>
      <svg viewBox={VIEW_BOX} aria-hidden className={cn("cafton-mark-bottom", layer)}>
        {bottom}
      </svg>
      <svg viewBox={VIEW_BOX} aria-hidden className={cn("cafton-mark-left", layer)}>
        {left}
      </svg>
    </div>
  );
}
