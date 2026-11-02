"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ROUTES } from "@/constants/routes";
import { MotionProvider } from "@/components/shared/motion/motion-provider";
import { DURATION } from "@/lib/motion";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { useRegisterFullScreen } from "@/features/register/lib/full-screen";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SplashScreen } from "@/components/shared/splash-screen";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useAppearance } from "@/lib/appearance-store";
import { cn } from "@/lib/utils";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isLoading: isSessionLoading } = useSession();
  const { isLoading: isMeLoading } = useMe();
  const { sidebarSide } = useAppearance();
  // The Register in full-screen mode has the whole screen: no side nav. Any other page keeps it.
  const fullScreen = useRegisterFullScreen() && pathname === ROUTES.register;

  useEffect(() => {
    if (!isSessionLoading && !session) router.replace(ROUTES.login);
  }, [isSessionLoading, session, router]);

  // Keep the brand splash up until we know who you are — including your role,
  // which decides what the sidebar and admin pages show. A `me` fetch that
  // errors falls through to rendering anyway rather than sticking on the splash.
  const ready = !isSessionLoading && !!session && !isMeLoading;
  const sidebar = !fullScreen && <AppSidebar />;

  return (
    <MotionProvider>
      {/* Once ready, the app renders underneath and the splash fades off the
          top of it, so the two connect instead of cutting. */}
      <AnimatePresence>
        {!ready && (
          <motion.div key="splash" initial={false} exit={{ opacity: 0 }} transition={{ duration: DURATION.base }}>
            <SplashScreen />
          </motion.div>
        )}
      </AnimatePresence>

      {ready && (
        <SidebarProvider>
          {sidebarSide === "left" && sidebar}
          <SidebarInset className={cn("min-w-0", fullScreen ? "p-4 md:p-6" : "p-6 pt-16 md:pt-6")}>
            {/* Phones: the sidebar is a drawer, opened from here (on its own side). */}
            {!fullScreen && (
              <SidebarTrigger
                variant="outline"
                size="icon"
                aria-label="Open navigation"
                className={cn("fixed top-3 z-30 md:hidden", sidebarSide === "right" ? "right-3" : "left-3")}
              />
            )}
            {children}
          </SidebarInset>
          {sidebarSide === "right" && sidebar}
        </SidebarProvider>
      )}
    </MotionProvider>
  );
}
