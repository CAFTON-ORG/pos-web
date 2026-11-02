import type { ReactNode } from "react";

/** The title block at the top of every auth page, so they all line up. */
export function AuthPageHeader({ title, description }: { title: ReactNode; description?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="text-sm text-muted-foreground text-pretty">{description}</p>}
    </div>
  );
}
