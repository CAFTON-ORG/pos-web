"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { Sidebar } from "@/components/layout/sidebar";
import { SplashScreen } from "@/components/shared/splash-screen";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isLoading: isSessionLoading } = useSession();
  const { isLoading: isMeLoading } = useMe();

  useEffect(() => {
    if (!isSessionLoading && !session) router.replace(ROUTES.login);
  }, [isSessionLoading, session, router]);

  // Keep the brand splash up until we know who you are — including your role,
  // which decides what the sidebar and admin pages show. A `me` fetch that
  // errors falls through to rendering anyway rather than sticking on the splash.
  if (isSessionLoading || !session) return <SplashScreen />;
  if (isMeLoading) return <SplashScreen />;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1 p-6 pt-16 md:pt-6">{children}</main>
    </div>
  );
}
