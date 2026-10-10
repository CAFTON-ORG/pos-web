import { Store } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";

/** Full-screen brand screen shown while the app boots and the auth session is
 * being resolved. Covers the whole viewport so no half-rendered UI flashes. */
export function SplashScreen() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-background">
      <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-500">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Store className="size-8" />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-2xl font-semibold tracking-tight">Cafton POS</span>
          <span className="text-sm text-muted-foreground">Point of sale</span>
        </div>
      </div>
      <Spinner className="size-5 text-muted-foreground" />
    </div>
  );
}
