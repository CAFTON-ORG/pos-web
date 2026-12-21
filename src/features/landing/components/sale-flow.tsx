import { cn } from "@/lib/utils";
import { SCREENSHOTS, type Screenshot } from "../lib/screenshots";
import { Eyebrow, LandingSection, SURFACE, SectionTitle, Shot } from "./landing-frame";
import { Reveal, RevealGroup, RevealItem } from "./reveal";

const STEPS: { name: string; title: string; text: string; shot: Screenshot; position: string }[] = [
  {
    name: "Register",
    title: "Ring it up",
    text: "Tap the photo, or press F2 and scan a barcode.",
    shot: SCREENSHOTS.flowRegister,
    position: "object-[left_40%]",
  },
  {
    name: "Checkout",
    title: "Take payment",
    text: "Cash with change, GCash or card. F12 charges.",
    shot: SCREENSHOTS.flowCheckout,
    position: "object-top",
  },
  {
    name: "Inventory",
    title: "Stock goes down",
    text: "Every sale takes what was sold off the shelf.",
    shot: SCREENSHOTS.inventoryOverview,
    position: "object-[left_75%]",
  },
  {
    name: "Dashboard",
    title: "See it all",
    text: "Sales, profit and what to reorder, updated live.",
    shot: SCREENSHOTS.flowDashboard,
    position: "object-left-top",
  },
];

/** How it works together (#153): one sale, step by step, each with the screen it happens on. */
export function SaleFlow() {
  return (
    <LandingSection aria-labelledby="flow-title">
      <Reveal>
        <Eyebrow className="mb-4">How it works together</Eyebrow>
        <SectionTitle id="flow-title">One sale, from the counter to the report.</SectionTitle>
        <p className="mt-3 mb-7 text-lg leading-relaxed text-pretty text-muted-foreground">
          Four steps, and every screen already knows what the last one did.
        </p>
      </Reveal>
      {/* The steps arrive in order, left to right, like the sale itself. */}
      <RevealGroup as="ol" step={0.1} className="flex flex-wrap gap-5">
        {STEPS.map((step, index) => (
          <RevealItem as="li" key={step.name} className={cn("min-w-0 flex-[1_1_240px] rounded-3xl p-5", SURFACE)}>
            <Shot
              shot={step.shot}
              sizes="(min-width: 1200px) 260px, (min-width: 640px) 45vw, 90vw"
              className={cn("h-[170px] w-full rounded-[14px] object-cover", step.position)}
            />
            <p className="mt-5 mb-1.5 font-mono text-xs font-medium tracking-[0.12em] text-primary uppercase">
              0{index + 1} · {step.name}
            </p>
            <h3 className="mb-1.5 text-[22px] font-semibold tracking-tight">{step.title}</h3>
            <p className="text-[15px] leading-normal text-pretty text-muted-foreground">{step.text}</p>
          </RevealItem>
        ))}
      </RevealGroup>
    </LandingSection>
  );
}
