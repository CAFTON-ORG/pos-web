"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ModeSwitch } from "@/components/shared/mode-switch";
import { SplashScreen } from "@/components/shared/splash-screen";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/features/auth/hooks/use-session";
import { useMe } from "@/features/auth/hooks/use-me";
import { useLogout } from "@/features/auth/hooks/use-login";

/**
 * The frame for choosing or creating a business (pos-web#173, #174): signed
 * in, with or without a business, and outside the app's sidebar. Signed out:
 * off to sign in.
 */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isLoading } = useSession();
  const { data: me, isLoading: isMeLoading } = useMe();
  const logout = useLogout();

  useEffect(() => {
    if (!isLoading && !session) router.replace(ROUTES.login);
  }, [isLoading, session, router]);

  if (isLoading || !session || isMeLoading) return <SplashScreen />;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="flex h-16 items-center justify-between gap-4 border-b px-4 sm:px-6">
        <Link href={me?.business ? ROUTES.dashboard : ROUTES.businesses} className="rounded-xl" aria-label="Cafton POS">
          <CaftonLogo size={32} withWordmark preload />
        </Link>
        <div className="flex items-center gap-2">
          {me && <span className="hidden text-sm text-muted-foreground sm:inline">{me.email}</span>}
          <ModeSwitch />
          <Button
            variant="ghost"
            size="sm"
            disabled={logout.isPending}
            onClick={() => logout.mutate(undefined, { onSettled: () => router.replace(ROUTES.login) })}
          >
            <LogOut data-icon="inline-start" />
            Sign out
          </Button>
        </div>
      </header>
      <main className="flex flex-1 justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-2xl">{children}</div>
      </main>
    </div>
  );
}
