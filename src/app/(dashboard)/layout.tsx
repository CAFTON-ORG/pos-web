"use client";

import { Suspense, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ROUTES } from "@/constants/routes";
import { MotionProvider } from "@/components/shared/motion/motion-provider";
import { DURATION } from "@/lib/motion";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { useRegisterFullScreen } from "@/features/register/lib/full-screen";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopBar } from "@/components/layout/app-top-bar";
import { initialSidebarOpen } from "@/components/layout/sidebar-state";
import { SplashScreen } from "@/components/shared/splash-screen";
import { SettingsModal } from "@/features/settings/components/settings-modal";
import { BusinessDialogs } from "@/features/businesses/components/business-dialogs";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAppearanceValue } from "@/lib/appearance-store";
import { setCurrentBusinessId } from "@/lib/current-business";
import { cn } from "@/lib/utils";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isLoading: isSessionLoading } = useSession();
  const { data: me, isLoading: isMeLoading } = useMe();
  // What this device keeps per business (the Register's cart, the location) follows who's signed in.
  setCurrentBusinessId(me?.business?.id ?? null);
  const noBusiness = !!me && !me.business;
  const sidebarSide = useAppearanceValue("sidebarSide");
  // Read once on the client (the provider only mounts after sign-in is known, never on the server).
  const [sidebarDefaultOpen] = useState(initialSidebarOpen);
  // The Register in full-screen mode has the whole screen: no side nav. Any other page keeps it.
  const fullScreen = useRegisterFullScreen() && pathname === ROUTES.register;

  useEffect(() => {
    if (!isSessionLoading && !session) router.replace(ROUTES.login);
  }, [isSessionLoading, session, router]);

  // Signed in without a business (a new account, or one removed from every
  // business): pick one, answer an invitation, or create one first.
  useEffect(() => {
    if (noBusiness) router.replace(ROUTES.businesses);
  }, [noBusiness, router]);

  // Keep the brand splash up until we know who you are — including your role,
  // which decides what the sidebar and admin pages show. A `me` fetch that
  // errors falls through to rendering anyway rather than sticking on the splash.
  const ready = !isSessionLoading && !!session && !isMeLoading && !noBusiness;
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
        // Two separate parts, side by side: the sidebar, and the main content.
        // From md up the screen itself never scrolls: the sidebar stays put and
        // the main content is a raised panel that scrolls on its own. Phones
        // scroll the page as usual, with the sidebar as a drawer.
        // Fixed widths whatever the text size or style (shadcn's rem-based ones grow and shrink with them):
        // 256px open, 64px as the icon rail. The inset rail is the icon width plus its padding (spacing × 4),
        // so the icon width is whatever makes that exactly 64px.
        <SidebarProvider
          defaultOpen={sidebarDefaultOpen}
          className="md:h-svh md:overflow-hidden"
          style={
            {
              "--sidebar-width": "256px",
              "--sidebar-width-icon": "calc(64px - var(--spacing) * 4)",
            } as CSSProperties
          }
        >
          {sidebarSide === "left" && sidebar}
          <SidebarInset
            data-app-scroll
            className={cn(
              "min-w-0 overflow-x-clip md:overflow-y-auto",
              // What pages size and stick against: the top bar's height, and the
              // height left for a page that fills the panel exactly (the Register).
              fullScreen
                ? "[--app-header-height:0px] [--page-height:calc(100svh_-_3rem)] md:h-svh"
                : cn(
                    "[--app-header-height:3.5rem] [--page-height:calc(100svh_-_1rem_-_var(--app-header-height)_-_3rem)]",
                    "md:my-2 md:h-[calc(100svh_-_1rem)] md:rounded-2xl md:border md:border-sidebar-border md:shadow-sm",
                    sidebarSide === "right" ? "md:ml-2" : "md:mr-2",
                  ),
            )}
          >
            {!fullScreen && (
              <Suspense fallback={null}>
                <AppTopBar />
              </Suspense>
            )}
            <div className="flex min-w-0 flex-1 flex-col p-4 md:p-6">{children}</div>
          </SidebarInset>
          {sidebarSide === "right" && sidebar}
          {/* Settings opens over any page (?settings=…); it reads the URL, hence Suspense. */}
          <Suspense fallback={null}>
            <SettingsModal />
          </Suspense>
        </SidebarProvider>
      )}
      {/* "All businesses" and "Create business" (the switcher, Settings). Outside the ready
          block: a business switch reloads that, and the modal closes itself after it. */}
      {session && <BusinessDialogs />}
    </MotionProvider>
  );
}
