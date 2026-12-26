import { Check } from "lucide-react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { DEVICE_SHOTS, SCREENSHOTS } from "../lib/screenshots";
import {
  Eyebrow,
  LandingSection,
  MONO_LABEL,
  SCROLL_MARGIN,
  STORY_TITLE,
  SURFACE,
  SectionTitle,
  Shot,
} from "./landing-frame";
import { RegisterDemo } from "./register-demo";
import { Reveal } from "./reveal";
import { Parallax, SettleTilt } from "./scroll-motion";
import { GetStartedCta } from "./session-cta";

/** The Register's keys, as `features/register/lib/shortcuts.ts` binds them. */
const KEYS = [
  { keys: ["F2"], text: "Search or scan a barcode" },
  { keys: ["F4", "F8"], text: "Order discount, Senior and PWD discount" },
  { keys: ["F12"], text: "Charge, with change worked out for you" },
];

const INVENTORY = [
  "Stock at each store and warehouse",
  "Counts, adjustments and transfers",
  "Stock value at cost, by category",
];

/** A small label on a story card ("Any screen"). */
function Tag({ children }: { children: string }) {
  return (
    <p className="mb-3.5 inline-block rounded-full bg-muted px-3 py-1.5 text-xs font-semibold tracking-[0.08em] text-primary uppercase">
      {children}
    </p>
  );
}

const CARD = "overflow-hidden rounded-[32px] p-6 sm:p-10";

/**
 * The product story (#150, #151): each part of the app gets a card of its
 * own, with what it does and the real screen. The Register leads, with its
 * keys; then the phone, inventory, and the dashboard with reports. Each
 * card comes in on its own as it reaches the screen.
 *
 * `#mobile`, `#inventory` and `#reports` sit inside `#register`, so the
 * header's menus can jump to each part: the section indicator picks the
 * deepest section whose top has passed under the header, so each takes over
 * from Register in turn (see `useActiveSection`).
 */
export function ProductStory() {
  return (
    <LandingSection id="register" aria-labelledby="story-title" innerClassName="flex flex-col gap-7" className="pb-0">
      <Reveal>
        <Eyebrow className="mb-4">Product story</Eyebrow>
        <SectionTitle id="story-title">Each part gets its own stage.</SectionTitle>
      </Reveal>

      <Reveal>
        <article className={cn("flex flex-wrap items-center gap-10", CARD, SURFACE)}>
          <div className="min-w-0 flex-[1_1_360px]">
            <p className={MONO_LABEL}>01 · POS Register</p>
            <h3 className={cn("mt-3 mb-3.5", STORY_TITLE)}>Built for the morning rush.</h3>
            <p className="text-[17px] leading-relaxed text-pretty text-muted-foreground">
              Pick a category, tap the photo, adjust the quantity and charge. Every step has a key, so the line never
              waits on the screen.
            </p>
            <dl className="mt-7 flex flex-col">
              {KEYS.map(({ keys, text }) => (
                <div key={text} className="flex items-center gap-4 border-t py-4 last:border-b sm:gap-5">
                  {/* Narrower on phones, so the description keeps room to read (F4 F8 is the widest pair). */}
                  <dt className="w-[92px] flex-none sm:w-[130px]">
                    <KbdGroup>
                      {keys.map((key) => (
                        <Kbd key={key} className="h-8 min-w-10 px-2 text-base font-semibold text-primary">
                          {key}
                        </Kbd>
                      ))}
                    </KbdGroup>
                  </dt>
                  <dd className="text-[15px] text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="min-w-0 flex-[1.2_1_420px] perspective-[1800px]">
            {/* Turned further away as it enters, it settles into its pose by the middle of the screen. */}
            {/* The Register in use, desktop, or the phone or tablet layout in its own frame on those screens. */}
            <SettleTilt className="rounded-[28px] bg-device p-3 shadow-2xl shadow-shade/25 rotate-x-[calc(8deg*var(--tilt,1))] -rotate-y-[calc(16deg*var(--tilt,1))] -rotate-z-[calc(3deg*var(--tilt,1))] max-lg:mx-auto max-sm:max-w-[260px] max-sm:rounded-[40px] max-sm:p-2.5 sm:max-lg:max-w-[440px] sm:max-lg:rounded-[34px] sm:max-lg:p-3.5">
              <RegisterDemo
                sizes="(min-width: 75rem) 600px, (min-width: 64rem) 50vw, (min-width: 40rem) 412px, 240px"
                className="h-auto w-full rounded-[18px] max-sm:rounded-[30px] sm:max-lg:rounded-[22px]"
              />
            </SettleTilt>
          </div>
        </article>
      </Reveal>

      <Reveal>
        <article
          id="mobile"
          tabIndex={-1}
          aria-labelledby="mobile-title"
          className={cn(
            "flex flex-wrap items-center gap-10 bg-card shadow-xl shadow-shade/5 outline-none",
            SCROLL_MARGIN,
            CARD,
          )}
        >
          <div className="min-w-0 flex-[1_1_320px]">
            <Tag>Any screen</Tag>
            <h3 id="mobile-title" className={cn("mb-3.5", STORY_TITLE)}>Sell from the phone in your pocket.</h3>
            <p className="mb-7 text-[17px] leading-relaxed text-pretty text-muted-foreground">
              The Register works on phones, tablets and desktops. On a phone the cart folds into one bar, so staff can
              take orders at the table or the pop-up stall.
            </p>
            <GetStartedCta size="lg" arrow={false} label="Start selling" className="rounded-full px-6" />
          </div>
          {/* The two phones drift a little against each other as they pass, for depth. */}
          <div className="flex min-w-0 flex-[1.3_1_420px] items-end justify-center gap-[18px]">
            <Parallax
              distance={20}
              className="w-[42%] max-w-[220px] translate-y-6 rounded-[34px] sm:w-[34%] bg-device p-2 shadow-2xl shadow-shade/25"
            >
              <Shot shot={SCREENSHOTS.registerPhone} sizes="204px" className="h-auto w-full rounded-[27px]" />
            </Parallax>
            <Parallax
              distance={-14}
              className="w-[42%] max-w-[220px] rounded-[34px] sm:w-[34%] bg-device p-2 shadow-2xl shadow-shade/25"
            >
              <Shot shot={SCREENSHOTS.currentSalePhone} sizes="204px" className="h-auto w-full rounded-[27px]" />
            </Parallax>
          </div>
        </article>
      </Reveal>

      <Reveal>
        <article
          id="inventory"
          tabIndex={-1}
          aria-labelledby="inventory-title"
          className={cn("flex flex-wrap-reverse items-center gap-10 outline-none", SCROLL_MARGIN, CARD, SURFACE)}
        >
          {/* A laptop on a desktop; on a phone or tablet, that device with the screen as it lays out there. */}
          <div className="min-w-0 flex-[1.3_1_460px]">
            <div className="rounded-t-[18px] bg-device px-2.5 pt-2.5 max-lg:mx-auto max-lg:pb-2.5 max-sm:max-w-[280px] max-sm:rounded-[40px] sm:max-lg:max-w-[460px] sm:max-lg:rounded-[32px] sm:max-lg:p-3.5">
              <Shot
                shot={DEVICE_SHOTS.inventory}
                sizes="(min-width: 75rem) 620px, (min-width: 64rem) 55vw, (min-width: 40rem) 432px, 260px"
                className="h-auto w-full rounded-t-[10px] max-sm:rounded-[30px] sm:max-lg:rounded-[20px]"
              />
            </div>
            <div aria-hidden className="-mx-[4%] h-3.5 rounded-b-[14px] bg-device-stand max-lg:hidden" />
          </div>
          <div className="min-w-0 flex-[1_1_320px]">
            <Tag>Inventory</Tag>
            <h3 id="inventory-title" className={cn("mb-3.5", STORY_TITLE)}>Know what&apos;s on the shelf before it runs out.</h3>
            <p className="text-[17px] leading-relaxed text-pretty text-muted-foreground">
              Sales take stock down and deliveries put it back. Low and out-of-stock items are flagged, with Restock
              right on their row.
            </p>
            <ul className="mt-6 flex flex-col gap-3 text-[15px]">
              {INVENTORY.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check aria-hidden className="size-5 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </article>
      </Reveal>

      <Reveal>
        <article
          id="reports"
          tabIndex={-1}
          aria-labelledby="reports-title"
          className={cn(
            "flex flex-col items-center bg-card text-center shadow-xl shadow-shade/5 outline-none",
            SCROLL_MARGIN,
            CARD,
          )}
        >
          <Tag>Dashboard &amp; reports</Tag>
          <h3 id="reports-title" className={cn("mb-3.5", STORY_TITLE)}>
            See the whole shift at a glance.
          </h3>
          <p className="max-w-[620px] text-[17px] leading-relaxed text-pretty text-muted-foreground">
            Today&apos;s sales, gross profit and what to reorder, with reports for any period you pick. Export to Excel
            or PDF, or print.
          </p>
          <div className="mt-8 w-full max-w-[780px] max-sm:max-w-[280px] sm:max-lg:max-w-[480px]">
            <div className="rounded-t-[20px] bg-device px-3 pt-3 max-lg:pb-3 max-sm:rounded-[40px] max-sm:p-2.5 sm:max-lg:rounded-[32px] sm:max-lg:p-3.5">
              <Shot
                shot={DEVICE_SHOTS.dashboard}
                sizes="(min-width: 64rem) 756px, (min-width: 40rem) 452px, 260px"
                className="h-auto w-full rounded-t-[10px] max-sm:rounded-[30px] sm:max-lg:rounded-[20px]"
              />
            </div>
            <div aria-hidden className="-mx-[5%] h-4 rounded-b-2xl bg-device-stand max-lg:hidden" />
          </div>
        </article>
      </Reveal>
    </LandingSection>
  );
}
