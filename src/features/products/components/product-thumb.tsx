import { cn } from "@/lib/utils";

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length >= 2 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

/** The product photo, or its initials until one is uploaded. */
export function ProductThumb({ name, imageUrl, className }: { name: string; imageUrl: string | null; className?: string }) {
  if (imageUrl) {
    // R2 URLs (already resized on upload) or a blob: preview mid-upload — neither benefits from next/image.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt="" className={cn("size-10 shrink-0 rounded-lg object-cover", className)} />;
  }
  return (
    <div
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground",
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
