"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ROUTES } from "@/constants/routes";
import { EASE } from "@/lib/motion";

/**
 * A template remounts on every navigation, so each page fades in and rises a
 * little as it arrives: moving between pages reads as one place, not a cut.
 * The Register is left out: cashiers need it the instant they tap it.
 */
export default function DashboardTemplate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === ROUTES.register) return children;

  return (
    <motion.div
      className="min-w-0"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
