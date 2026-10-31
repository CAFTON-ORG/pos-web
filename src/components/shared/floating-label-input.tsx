"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type FloatingLabelInputProps = React.ComponentProps<typeof Input> & {
  label: string;
  icon?: React.ReactNode;
  endAdornment?: React.ReactNode;
  error?: string;
  containerClassName?: string;
};

/**
 * A "notched outline" input: the label sits centered like a placeholder until
 * the field is focused or filled, then floats up to overlap the top border —
 * the standard Material-style pattern. Built on the existing shadcn `Input`
 * so it inherits the app's border/focus/error styling.
 */
export const FloatingLabelInput = React.forwardRef<HTMLInputElement, FloatingLabelInputProps>(
  ({ label, icon, endAdornment, error, id, className, containerClassName, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className={cn("flex flex-col gap-1.5", containerClassName)}>
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 text-muted-foreground peer-focus:text-foreground">
              {icon}
            </span>
          )}

          <Input
            ref={ref}
            id={inputId}
            placeholder=" "
            aria-invalid={!!error}
            className={cn(
              "peer h-11 placeholder:text-transparent",
              icon && "pl-10",
              endAdornment && "pr-10",
              className,
            )}
            {...props}
          />

          <label
            htmlFor={inputId}
            className={cn(
              "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded bg-transparent px-1 text-sm text-muted-foreground transition-all duration-150",
              // The background only needs to exist once the label overlaps the
              // border — that's what makes it read as a "notch" cut into the
              // outline. While resting inside the field, it must stay
              // transparent or it shows as a stray highlight over the input.
              "peer-focus:top-0 peer-focus:bg-card peer-focus:text-xs peer-focus:text-foreground",
              "peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:bg-card peer-[:not(:placeholder-shown)]:text-xs",
              icon && "left-9 peer-focus:left-3 peer-[:not(:placeholder-shown)]:left-3",
            )}
          >
            {label}
          </label>

          {endAdornment && (
            <span className="absolute right-3 top-1/2 flex -translate-y-1/2">{endAdornment}</span>
          )}
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  },
);
FloatingLabelInput.displayName = "FloatingLabelInput";

export const FloatingLabelPasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<FloatingLabelInputProps, "type" | "endAdornment">
>((props, ref) => {
  const [visible, setVisible] = React.useState(false);

  return (
    <FloatingLabelInput
      {...props}
      ref={ref}
      type={visible ? "text" : "password"}
      endAdornment={
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          className="text-muted-foreground"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      }
    />
  );
});
FloatingLabelPasswordInput.displayName = "FloatingLabelPasswordInput";
