"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { DEFAULT_MODE } from "@/lib/appearance";

export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider attribute="class" defaultTheme={DEFAULT_MODE} enableSystem disableTransitionOnChange {...props}>
      {children}
    </NextThemesProvider>
  );
}
