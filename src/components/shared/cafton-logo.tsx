import Image from "next/image";
import { cn } from "@/lib/utils";

type CaftonLogoProps = {
  /** Width and height of the logo tile, in px. */
  size?: number;
  /** Show "Cafton POS" next to the tile. */
  withWordmark?: boolean;
  /** Load it right away: for logos above the fold (auth pages, sidebar). */
  preload?: boolean;
  className?: string;
  wordmarkClassName?: string;
};

/**
 * The Cafton POS logo: `public/cafton-logo.png`, the white mark on its dark
 * patterned tile. It's the brand everywhere it appears; never stand an icon in
 * for it. The tile's look is fixed (it's the artwork), so it reads the same in
 * light and dark mode. For the animated mark, see `CaftonMark`.
 */
export function CaftonLogo({
  size = 32,
  withWordmark = false,
  preload = false,
  className,
  wordmarkClassName,
}: CaftonLogoProps) {
  const tile = (
    <Image
      src="/cafton-logo.png"
      alt={withWordmark ? "" : "Cafton POS"}
      width={size}
      height={size}
      preload={preload}
      className={cn("shrink-0 rounded-[22%] shadow-xs", !withWordmark && className)}
    />
  );

  if (!withWordmark) return tile;

  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      {tile}
      <span className={cn("font-heading text-lg font-semibold tracking-tight", wordmarkClassName)}>Cafton POS</span>
    </span>
  );
}
