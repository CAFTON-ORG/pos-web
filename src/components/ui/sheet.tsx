"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"

import { cn } from "@/lib/utils"
import {
  FRAMED_BODY,
  FRAMED_EDGE,
  ModalFrameProvider,
  useModalFrame,
  useModalFrameState,
  useStaticModals,
} from "@/lib/modal-frame"
import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

/** Widths a side sheet comes in, from the small screen breakpoint up. */
const SHEET_SIZES = {
  default: "data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
  md: "data-[side=left]:sm:max-w-md data-[side=right]:sm:max-w-md",
  lg: "data-[side=left]:sm:max-w-2xl data-[side=right]:sm:max-w-2xl",
  xl: "data-[side=left]:sm:max-w-3xl data-[side=right]:sm:max-w-3xl",
} as const

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  const still = useStaticModals()
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/30 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-sm",
        still && "transition-none",
        className
      )}
      {...props}
    />
  )
}

/**
 * A sheet from an edge of the screen (the app keeps them for phone-only panels
 * from the bottom). With a `SheetBody` inside, it's the standard modal frame
 * (#123): `SheetHeader` and `SheetFooter` are fixed bars, and only the body
 * scrolls, passing under both. Without one, it stacks as before.
 */
function SheetContent({
  className,
  children,
  side = "right",
  size = "default",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  size?: keyof typeof SHEET_SIZES
  showCloseButton?: boolean
}) {
  const frame = useModalFrameState()
  const { framed, still } = frame

  return (
    <ModalFrameProvider value={frame}>
      <SheetPortal>
        <SheetOverlay />
        <SheetPrimitive.Popup
          data-slot="sheet-content"
          data-side={side}
          data-size={size}
          data-framed={framed || undefined}
          className={cn(
            "fixed z-50 flex flex-col bg-popover bg-clip-padding text-sm text-popover-foreground shadow-xl transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem]",
            SHEET_SIZES[size],
            framed &&
              "overflow-hidden data-[side=bottom]:max-h-[90svh] data-[side=top]:max-h-[90svh]",
            still && "transition-none",
            className
          )}
          {...props}
        >
          {children}
          {/* Over the header bar; last in tab order, as before. */}
          {showCloseButton && (
            <SheetPrimitive.Close
              data-slot="sheet-close"
              render={
                <Button
                  variant="ghost"
                  className="absolute top-4 right-4 z-20 bg-secondary"
                  size="icon-sm"
                />
              }
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </SheetPrimitive.Close>
          )}
        </SheetPrimitive.Popup>
      </SheetPortal>
    </ModalFrameProvider>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  const frame = useModalFrame()
  const framed = !!frame?.framed
  return (
    <div
      data-slot="sheet-header"
      data-covered={(framed && frame.scrolled) || undefined}
      className={cn(
        "flex flex-col gap-1.5 p-6",
        framed && [FRAMED_EDGE, "border-b pt-6 pr-14 pb-4"],
        framed && frame.still && "transition-none",
        className
      )}
      {...props}
    />
  )
}

/** The part of a framed sheet that scrolls, scrollbar and all. Rendering it switches the sheet to the frame. */
function SheetBody({
  className,
  ref,
  ...props
}: React.ComponentProps<"div">) {
  const setBody = useModalFrame()?.setBody
  const register = React.useCallback(
    (element: HTMLDivElement | null) => {
      setBody?.(element)
      if (typeof ref === "function") ref(element)
      else if (ref) ref.current = element
    },
    [setBody, ref]
  )
  return (
    <div
      ref={register}
      data-slot="sheet-body"
      className={cn("flex flex-col gap-5 px-6", FRAMED_BODY, className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  const frame = useModalFrame()
  const framed = !!frame?.framed
  return (
    <div
      data-slot="sheet-footer"
      data-covered={(framed && frame.more) || undefined}
      className={cn(
        "mt-auto flex flex-col gap-2 p-6",
        framed && [
          FRAMED_EDGE,
          "mt-0 flex-col-reverse border-t py-4 sm:flex-row sm:justify-end",
        ],
        framed && frame.still && "transition-none",
        className
      )}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
