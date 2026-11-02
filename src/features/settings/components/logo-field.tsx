"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ImageUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { PHOTO_TYPES } from "@/features/products/lib/image";
import { DURATION, EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** The first image among dropped or pasted files, if any. */
const firstImage = (files: FileList | undefined | null) => [...(files ?? [])].find((f) => f.type.startsWith("image/"));

/**
 * The store's logo: picked with the button, dropped on the area, or pasted
 * (while `pasteActive`, i.e. its tab is open). Shows the picked image beside
 * what the printer will print, so the black-and-white conversion isn't a surprise.
 */
export function LogoField({
  printed,
  original,
  uploading,
  progress,
  pasteActive,
  onPick,
  onRemove,
}: {
  /** The printer-ready logo (saved, or just converted). */
  printed: string | null;
  /** The image as picked, before conversion; only for one picked here. */
  original: string | null;
  uploading: boolean;
  progress: number | null;
  pasteActive: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!pasteActive) return;
    function onPaste(event: ClipboardEvent) {
      const image = firstImage(event.clipboardData?.files);
      if (!image) return;
      event.preventDefault();
      onPick(image);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pasteActive, onPick]);

  return (
    <Field data-part="logo">
      <FieldLabel htmlFor="store-logo">Logo</FieldLabel>
      <div
        className={cn(
          "flex flex-col gap-3 rounded-xl border border-dashed p-3 transition-colors",
          dragging && "border-primary bg-primary/5",
        )}
        onDragOver={(event) => {
          if (![...event.dataTransfer.items].some((item) => item.kind === "file")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const image = firstImage(event.dataTransfer.files);
          if (image) onPick(image);
        }}
      >
        {/* A new logo scales in over the old one; removing it fades it out before the slot empties. */}
        <AnimatePresence initial={false}>
          {printed && (
            <motion.div
              key="logos"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATION.base, ease: EASE }}
              className="flex flex-col gap-2"
            >
              <div className="flex flex-wrap gap-4">
                <AnimatePresence mode="popLayout" initial={false}>
                  {original && <LogoImage key={`original-${original}`} src={original} caption="Your image" />}
                  <LogoImage
                    key={`printed-${printed}`}
                    src={printed}
                    caption={original ? "As the printer prints it" : "Printed logo"}
                  />
                </AnimatePresence>
              </div>
              {/* Upload progress as a thin bar (scaleX), as well as the button's text. */}
              <AnimatePresence>
                {uploading && (
                  <motion.div
                    key="progress"
                    aria-hidden
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-1 w-48 max-w-full overflow-hidden rounded-full bg-muted"
                  >
                    <motion.div
                      className="h-full origin-left rounded-full bg-primary"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: (progress ?? 0) / 100 }}
                      transition={{ duration: DURATION.base, ease: EASE }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="pointer-coarse:h-10"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            <ImageUp data-icon="inline-start" />
            {uploading ? `Uploading… ${progress ?? 0}%` : printed ? "Change" : "Add a logo"}
          </Button>
          {printed && (
            <Button type="button" variant="ghost" size="sm" className="pointer-coarse:h-10" onClick={onRemove}>
              Remove
            </Button>
          )}
          <span className="text-xs text-muted-foreground pointer-coarse:hidden">or drop an image here, or paste one</span>
        </div>
        <input
          ref={input}
          id="store-logo"
          type="file"
          accept={PHOTO_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onPick(file);
            // Lets the same file be picked again after a failed upload.
            event.target.value = "";
          }}
        />
      </div>
      <FieldDescription>
        Printed above the store name. Receipt printers only print black dots, so it&apos;s turned into black and white
        (dark areas become dots); a simple, high-contrast logo prints best.
      </FieldDescription>
    </Field>
  );
}

function LogoImage({ src, caption, ref }: { src: string; caption: string; ref?: Ref<HTMLElement> }) {
  return (
    <motion.figure
      ref={ref}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: DURATION.base, ease: EASE }}
      className="flex flex-col gap-1"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-16 max-w-48 rounded border bg-white object-contain p-1" />
      <figcaption className="text-xs text-muted-foreground">{caption}</figcaption>
    </motion.figure>
  );
}
