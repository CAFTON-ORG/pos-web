import Link from "next/link";
import { Store } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export function AuthHeader() {
  return (
    <header className="flex h-14 items-center justify-between border-b px-4 sm:px-6">
      <Link href={ROUTES.home} className="flex items-center gap-2">
        <Store className="size-6" />
        <span className="text-lg font-semibold">Cafton POS</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}
