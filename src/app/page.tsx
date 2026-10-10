"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { SplashScreen } from "@/components/shared/splash-screen";

export default function RootPage() {
  const router = useRouter();
  const { data: session, isLoading } = useSession();

  useEffect(() => {
    if (isLoading) return;
    router.replace(session ? ROUTES.dashboard : ROUTES.login);
  }, [isLoading, session, router]);

  return <SplashScreen />;
}
