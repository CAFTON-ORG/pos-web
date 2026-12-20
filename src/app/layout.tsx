import type { Metadata } from "next";
import { DM_Sans, Geist, Geist_Mono, Inter, Manrope, Outfit, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { APPEARANCE_ATTRIBUTES, APPEARANCE_SCRIPT, DEFAULT_APPEARANCE } from "@/lib/appearance";
import { ThemeProvider } from "@/providers/theme-provider";
import { QueryProvider } from "@/providers/query-provider";
import { AuthRefreshBridge } from "@/features/auth/components/auth-refresh-bridge";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ScrollProgress } from "@/components/shared/scroll-progress";
import { Toaster } from "@/components/ui/sonner";
import { CookieConsent } from "@/components/shared/cookie-consent";

// The heading and body fonts a device can pick in Settings (FONTS in lib/appearance.ts). Only the
// default is preloaded: the others download only on a device that uses them.
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });
const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", preload: false });
const plusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta-sans", preload: false });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", preload: false });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", preload: false });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cafton POS",
  description: "Point of sale for Cafton.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Smooth in-page scrolling on the landing page (globals.css); Next keeps route changes instant.
      data-scroll-behavior="smooth"
      // next-themes and the appearance script set attributes here before React hydrates.
      suppressHydrationWarning
      {...Object.fromEntries(
        Object.entries(APPEARANCE_ATTRIBUTES).map(([key, attribute]) => [
          attribute,
          DEFAULT_APPEARANCE[key as keyof typeof APPEARANCE_ATTRIBUTES],
        ]),
      )}
      className={cn(
        "h-full antialiased font-sans",
        dmSans.variable,
        geistSans.variable,
        inter.variable,
        plusJakartaSans.variable,
        manrope.variable,
        outfit.variable,
        spaceGrotesk.variable,
        geistMono.variable,
      )}
    >
      <head>
        {/* Applies this device's appearance before the first paint, so the default never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Here, once, so it stays put across every page and navigation. */}
        <ScrollProgress />
        <ThemeProvider>
          <QueryProvider>
            <AuthRefreshBridge />
            <TooltipProvider>
              {children}
              <Toaster richColors position="top-right" />
              <CookieConsent />
            </TooltipProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
