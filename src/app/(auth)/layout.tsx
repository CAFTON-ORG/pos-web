import type { ReactNode } from "react";
import { AuthHeader } from "@/components/layout/auth-header";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <AuthHeader />
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="rounded-xl border bg-card p-6 shadow-sm">{children}</div>
        </div>
      </div>
    </div>
  );
}
