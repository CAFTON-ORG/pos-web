import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ApiError } from "@/lib/api/client";

/** A failed request on an auth form, shown in place above the fields rather
 * than as a toast that disappears before it's read. */
export function FormError({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Alert variant="destructive" className="animate-in fade-in-0 duration-200">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
}
