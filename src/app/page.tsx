import type { Metadata } from "next";
import { LandingPage } from "@/features/landing/components/landing-page";

export const metadata: Metadata = {
  title: "Cafton POS: point of sale for cafés and small shops",
  description:
    "A point-of-sale system for cafés and small shops: manage sales, inventory, purchasing and daily reports in one place.",
};

// The public home page (#136). Signed in or not, everyone lands here; the header's button leads on.
export default function HomePage() {
  return <LandingPage />;
}
