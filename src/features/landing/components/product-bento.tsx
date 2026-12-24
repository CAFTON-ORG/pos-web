import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { DEVICE_SHOTS } from "../lib/screenshots";
import { LandingSection, MONO_LABEL, SURFACE, SectionTitle, Shot } from "./landing-frame";
import { Reveal, RevealGroup, RevealItem } from "./reveal";

function BentoCard({
  number,
  name,
  title,
  text,
  className,
  children,
}: {
  number: string;
  name: string;
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <RevealItem
      as="article"
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-[28px] px-7 pt-7", SURFACE, className)}
    >
      <p className={MONO_LABEL}>
        {number} · {name}
      </p>
      <h3 className="mt-2.5 mb-1.5 text-[26px] font-semibold tracking-tight">{title}</h3>
      <p className="max-w-[380px] text-[15px] leading-normal text-pretty text-muted-foreground">{text}</p>
      {children}
    </RevealItem>
  );
}

/**
 * What it runs (#149): the five parts of the app, each with a screenshot of
 * the real screen: the Register on a tablet and a phone, the dashboard on a
 * laptop, inventory and reports as they look in the app. On a phone or a
 * tablet each card shows the screen as it lays out on that device instead.
 */
export function ProductBento() {
  return (
    <LandingSection id="how" aria-labelledby="how-title">
      <Reveal>
        <SectionTitle id="how-title">One system, every part of the counter.</SectionTitle>
        <p className="mt-3 mb-7 max-w-[620px] text-lg leading-relaxed text-pretty text-muted-foreground">
          The same clean screens from the till to the stockroom, so your staff learn it once.
        </p>
      </Reveal>

      {/* Each row's cards come in one after another as the row reaches the screen. */}
      <RevealGroup className="flex flex-wrap gap-5">
        <BentoCard
          number="01"
          name="Register"
          title="The Register"
          text="Photo tiles by category, a live cart, discounts and one-key charge."
          className="flex-[1.6_1_560px] max-sm:basis-full"
        >
          <div className="mt-7 w-[84%] self-end perspective-[1600px] max-sm:w-[64%] max-sm:self-center">
            <div className="origin-bottom-right rounded-t-[26px] bg-device p-3 pb-0 shadow-2xl shadow-shade/25 rotate-x-[10deg] -rotate-y-[12deg] rotate-z-2 max-sm:rounded-t-[32px] max-sm:p-2 max-sm:pb-0">
              <Shot
                shot={DEVICE_SHOTS.registerTabletUp}
                sizes="(min-width: 75rem) 560px, (min-width: 40rem) 80vw, 220px"
                className="h-[220px] w-full rounded-t-2xl object-cover object-top sm:h-[290px]"
              />
            </div>
          </div>
        </BentoCard>

        <BentoCard
          number="02"
          name="Dashboard"
          title="Admin dashboard"
          text="Sales, gross profit and stock in one view."
          className="flex-[1_1_380px] max-sm:basis-full"
        >
          {/* A laptop on a desktop; on a tablet or a phone, that device. */}
          <div className="mt-7 w-full pb-6 max-lg:pb-0 max-sm:mx-auto max-sm:w-[210px]">
            <div className="rounded-t-[14px] bg-device px-2 pt-2 max-sm:rounded-t-[34px] sm:max-lg:rounded-t-[24px] sm:max-lg:px-3 sm:max-lg:pt-3">
              <Shot
                shot={DEVICE_SHOTS.dashboard}
                sizes="(min-width: 75rem) 400px, (min-width: 40rem) 90vw, 194px"
                className="h-[210px] w-full rounded-t-lg object-cover object-left-top max-sm:rounded-t-[27px] sm:max-lg:rounded-t-[14px]"
              />
            </div>
            <div aria-hidden className="-mx-3.5 h-3 rounded-b-xl bg-device-stand max-lg:hidden" />
          </div>
        </BentoCard>
      </RevealGroup>

      <RevealGroup className="mt-5 flex flex-wrap gap-5">
        <BentoCard
          number="03"
          name="Mobile"
          title="On a phone"
          text="The full Register, sized for one hand."
          className="flex-[1_1_300px]"
        >
          <div className="mx-auto mt-7 w-[210px] rounded-t-[34px] bg-device px-2 pt-2">
            <Shot
              shot={DEVICE_SHOTS.phoneCard}
              sizes="194px"
              className="h-[210px] w-full rounded-t-[27px] object-cover object-top"
            />
          </div>
        </BentoCard>

        <BentoCard
          number="04"
          name="Inventory"
          title="Stock that adds up"
          text="Low and out-of-stock items flagged before the rush."
          className="flex-[1_1_300px] pb-7"
        >
          <Shot
            shot={DEVICE_SHOTS.inventoryOverview}
            sizes="(min-width: 75rem) 330px, 90vw"
            className="mt-6 h-[210px] w-full rounded-2xl border object-cover object-left-top"
          />
        </BentoCard>

        <BentoCard
          number="05"
          name="Reports"
          title="Sales reports"
          text="By product, category, cashier and payment method."
          className="flex-[1_1_300px] pb-7"
        >
          <Shot
            shot={DEVICE_SHOTS.reportsSummary}
            sizes="(min-width: 75rem) 330px, 90vw"
            className="mt-6 h-[210px] w-full rounded-2xl border object-cover object-left-top"
          />
        </BentoCard>
      </RevealGroup>
    </LandingSection>
  );
}
