import Image from "next/image";
import { Check } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { SAMPLE_SALE, SAMPLE_STOCK, peso, saleLines, sampleProduct } from "../lib/sample-cafe";
import { SCREENSHOTS, type Screenshot } from "../lib/screenshots";
import {
  COLUMN,
  EYEBROW,
  FLOAT,
  HALO,
  HAZE,
  LEAD,
  PANEL,
  PILL,
  SCROLL_MARGIN,
  SECTION_Y,
  SPLIT,
  SPLIT_REVERSED,
  SPLIT_TEXT,
  SectionTitle,
} from "./landing-frame";
import { GetStartedCta } from "./session-cta";

/** The Register's keys, as the app has them. */
const KEYS: { keys: string[]; text: string }[] = [
  { keys: ["F2"], text: "Search or scan a barcode" },
  { keys: ["F4", "F8"], text: "Order discount, Senior and PWD discount" },
  { keys: ["F12"], text: "Charge, with change worked out for you" },
];

/** A product as a floating card: its photo, name and price. */
function ProductCard({ id, drift, className }: { id: string; drift: "a" | "b"; className?: string }) {
  const product = sampleProduct(id);
  return (
    <div
      data-reveal="float"
      data-landing-float={drift}
      className={cn(FLOAT, "absolute p-2 text-[13px] max-sm:hidden", className)}
    >
      <Image
        src={product.photo}
        alt={product.name}
        width={320}
        height={320}
        sizes="150px"
        className="aspect-square w-full rounded-lg object-cover"
      />
      <p className="px-[5px] pt-[9px] pb-[5px] leading-[1.45]">
        {product.name}
        <br />
        <span className="text-muted-foreground">{peso(product.price)}</span>
      </p>
    </div>
  );
}

/** 01 · POS Register: the keys, beside the current sale with two of its products floating over it. */
function RegisterStory() {
  const lines = saleLines(SAMPLE_SALE);
  const total = peso(lines.reduce((sum, line) => sum + line.sum, 0));
  return (
    <article
      id="register"
      tabIndex={-1}
      aria-labelledby="register-title"
      className={cn(SECTION_Y, SCROLL_MARGIN, "outline-none")}
    >
      <div className={cn(COLUMN, SPLIT)}>
        <div data-reveal="text" className={SPLIT_TEXT}>
          <p className={EYEBROW}>01 · POS Register</p>
          <SectionTitle as="h3" id="register-title">
            Built for the morning rush.
          </SectionTitle>
          <p className={LEAD}>
            Pick a category, tap the photo, adjust the quantity and charge. Every step has a key, so the line never
            waits on the screen.
          </p>
          <dl className="w-full text-left">
            {KEYS.map((row) => (
              <div key={row.text} className="flex gap-[18px] border-t border-foreground/10 py-[13px]">
                <dt className="flex flex-[0_0_84px] items-start gap-[5px]">
                  {row.keys.map((key) => (
                    <Kbd key={key} className="h-auto px-2.5 py-1 text-[13px]">
                      {key}
                    </Kbd>
                  ))}
                </dt>
                <dd>{row.text}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={cn("relative py-9 pl-0 sm:pl-[60px]", "max-sm:py-0")}>
          <div aria-hidden className={cn(HAZE, "absolute inset-0")} />
          <div
            data-reveal="panel"
            className={cn(PANEL, "relative p-[22px] text-sm sm:py-[26px] sm:pr-[26px] sm:pl-[130px]")}
          >
            <div className="flex justify-between pb-3.5">
              <p className="text-[17px] font-medium">Current sale</p>
              <span className="text-muted-foreground">{lines.length} items</span>
            </div>
            <ul>
              {lines.map(({ product, qty, sum }) => (
                <li key={product.id} className="flex justify-between gap-2.5 border-t border-foreground/8 py-3.5">
                  <span>
                    {product.name}
                    <br />
                    <span className="text-muted-foreground">{peso(product.price)} / pc</span>
                  </span>
                  <span className="text-right">
                    {peso(sum)}
                    <br />
                    <span className="text-muted-foreground">× {qty}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex items-baseline justify-between py-4">
              <span className="text-muted-foreground">Total</span>
              <span className="text-[28px] font-medium">{total}</span>
            </p>
            <p className="flex justify-between rounded-[10px] bg-primary px-4 py-[13px] font-medium text-primary-foreground">
              <span>Charge {total}</span>
              <Kbd className="bg-shade/25 text-primary-foreground max-lg:hidden">F12</Kbd>
            </p>
          </div>
          <ProductCard id="iced" drift="a" className="top-0 left-0 w-[166px]" />
          <ProductCard id="ensaymada" drift="b" className="bottom-0 left-4 w-[150px]" />
        </div>
      </div>
    </article>
  );
}

/** One screen on the device ring: its frame's size and padding, the screenshot, and its place around the ring. */
type RingDevice = {
  shot: Screenshot;
  width: number;
  height: number;
  pad: number;
  radius: number;
  inner: number;
  angle: number;
};

const LANDSCAPE = { width: 600, height: 389, pad: 16, radius: 26, inner: 9 };
const PHONE = { width: 228, height: 434, pad: 9, radius: 34, inner: 24 };
const UPRIGHT = { width: 336, height: 402, pad: 14, radius: 26, inner: 11 };

/** Half the ring; the other half is the same six turned 180°, so a half-turn loops seamlessly. */
const RING: RingDevice[] = [
  { ...LANDSCAPE, shot: SCREENSHOTS.registerDesktop, angle: 0 },
  { ...PHONE, shot: SCREENSHOTS.currentSalePhone, angle: 28.9 },
  { ...LANDSCAPE, shot: SCREENSHOTS.inventory, angle: 57.8 },
  { ...UPRIGHT, shot: SCREENSHOTS.registerTablet, angle: 90 },
  { ...LANDSCAPE, shot: SCREENSHOTS.dashboard, angle: 122.3 },
  { ...PHONE, shot: SCREENSHOTS.registerPhone, angle: 151.2 },
];

/**
 * Any screen: the app's real screens on tablets and phones, standing in a
 * ring that turns slowly (and stops while the pointer is over it, or for
 * reduced motion). The phones show the phone layout and the tablets the
 * tablet's, as the app lays itself out on each.
 */
function AnyScreen() {
  return (
    <article aria-labelledby="any-screen-title" className={cn(SECTION_Y, "relative overflow-clip")}>
      <div
        className={cn(
          COLUMN,
          "flex flex-wrap items-end justify-center gap-x-[60px] gap-y-5 text-center sm:justify-between sm:text-left",
        )}
      >
        <div data-reveal="text" className="flex-[1_1_480px]">
          <p className={EYEBROW}>Any screen</p>
          <SectionTitle as="h3" id="any-screen-title" className="mx-auto mt-3.5 max-w-[460px] sm:mx-0">
            Sell from the phone in your pocket.
          </SectionTitle>
        </div>
        <div data-reveal="block" className="max-w-[480px] flex-[1_1_420px]">
          <p className={LEAD}>
            The Register works on phones, tablets and desktops. On a phone the cart folds into one bar, so staff can
            take orders at the table or the pop-up stall.
          </p>
          <GetStartedCta arrow={false} label="Start selling" className={cn(PILL, "mt-[18px]")} />
        </div>
      </div>

      <div
        role="img"
        aria-label="The Register, the current sale, the stock list and the dashboard on tablets and phones"
        className="landing-orbit-pause relative mt-[22px] h-[350px] perspective-[1200px] sm:h-[470px]"
      >
        <div aria-hidden className={cn(HALO, "absolute inset-x-[8%] top-0 -bottom-[4%]")} />
        <div className="absolute top-1/2 left-1/2 size-0 scale-70 transform-3d [transform:translateY(60px)_translateZ(550px)_rotateX(-4deg)] sm:scale-100">
          <div className="transform-3d">
            <div className="landing-orbit transform-3d">
              {[0, 180].map((half) => (
                <div
                  key={half}
                  className="absolute top-0 left-0 transform-3d"
                  style={{ transform: `rotateY(${half}deg)` }}
                >
                  {RING.map((device) => (
                    <div
                      key={device.angle}
                      className="absolute border-2 border-landing-device-edge bg-device shadow-[0_36px_54px_var(--landing-float-shade)] backface-hidden [-webkit-backface-visibility:hidden]"
                      style={{
                        left: -device.width / 2,
                        top: -device.height / 2,
                        width: device.width,
                        height: device.height,
                        padding: device.pad,
                        borderRadius: device.radius,
                        transform: `rotateY(${device.angle}deg) translateZ(-900px)`,
                      }}
                    >
                      <Image
                        src={device.shot.src}
                        alt=""
                        width={device.shot.width}
                        height={device.shot.height}
                        sizes={`${device.width - 2 * device.pad}px`}
                        // Not lazy: the ring's screens sit far back in 3D space, so the browser's
                        // "is it near the screen yet" check never fires for most of them (phones
                        // above all), and those pictures stay blank. They're small (sized to the device).
                        loading="eager"
                        className="block size-full object-cover object-top"
                        style={{ borderRadius: device.inner }}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

const STATUS = {
  out: { label: "Out of stock", className: "text-destructive" },
  low: { label: "Low stock", className: "text-warning" },
  ok: { label: "In stock", className: "text-muted-foreground" },
};

/** Inventory: what it keeps track of, beside the stock list with its three totals floating over it. */
function InventoryStory() {
  const ROW =
    "grid grid-cols-[minmax(0,1fr)_54px_84px] items-center gap-2 py-[11px] text-[13px] lg:grid-cols-[minmax(0,1fr)_60px_108px_84px] lg:gap-2.5";
  return (
    <article aria-labelledby="inventory-title" className={SECTION_Y}>
      <div className={cn(COLUMN, SPLIT)}>
        <div data-reveal="text" className={SPLIT_TEXT}>
          <p className={EYEBROW}>Inventory</p>
          <SectionTitle as="h3" id="inventory-title">
            Know what&apos;s on the shelf before it runs out.
          </SectionTitle>
          <p className={LEAD}>
            Sales take stock down and deliveries put it back. Low and out-of-stock items are flagged, with Restock right
            on their row.
          </p>
          <ul className="grid gap-3 text-left">
            {[
              "Stock at each store and warehouse",
              "Counts, adjustments and transfers",
              "Stock value at cost, by category",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <Check aria-hidden className="size-5 flex-none text-landing-accent" strokeWidth={1.7} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative pt-[58px]">
          <div aria-hidden className={cn(HAZE, "absolute inset-0")} />
          <div data-reveal="panel" className={cn(PANEL, "relative px-6 pt-[74px] pb-4")}>
            <div role="table" aria-label="Stock list">
              <div role="row" className={cn(ROW, "pt-0 text-muted-foreground")}>
                <span role="columnheader">Item</span>
                <span role="columnheader">On hand</span>
                <span role="columnheader">Status</span>
                <span role="columnheader" className="max-lg:hidden">
                  <span className="sr-only">Action</span>
                </span>
              </div>
              {SAMPLE_STOCK.map((row) => (
                <div role="row" key={row.name} data-reveal="row" className={cn(ROW, "border-t border-foreground/7")}>
                  <span role="cell">{row.name}</span>
                  <span role="cell">{row.qty} pc</span>
                  <span role="cell" className={STATUS[row.status].className}>
                    {STATUS[row.status].label}
                  </span>
                  <span role="cell" className="rounded-lg bg-secondary py-1 text-center max-lg:hidden">
                    Restock
                  </span>
                </div>
              ))}
            </div>
          </div>
          <dl className="absolute inset-x-3 top-0 grid grid-cols-3 gap-2 text-[13px] lg:inset-x-5 lg:gap-3">
            {[
              { label: "Low stock", value: "2" },
              { label: "Out of stock", value: "1" },
              { label: "Stock value", value: "₱16,459", small: true },
            ].map((kpi) => (
              <div key={kpi.label} data-reveal="float" className={cn(FLOAT, "px-2.5 py-3 lg:px-4 lg:py-3.5")}>
                <dt className="text-xs whitespace-nowrap text-muted-foreground lg:text-[13px]">{kpi.label}</dt>
                <dd
                  className={cn(
                    "leading-normal font-medium",
                    kpi.small ? "text-lg lg:text-[22px] lg:leading-[1.65]" : "text-lg lg:text-[26px] lg:leading-[1.4]",
                  )}
                >
                  {kpi.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </article>
  );
}

/** Dashboard & reports: the sample café's daily sales chart, with its totals floating over it. */
function ReportsStory() {
  return (
    <article
      id="reports"
      tabIndex={-1}
      aria-labelledby="reports-title"
      className={cn(SECTION_Y, SCROLL_MARGIN, "outline-none")}
    >
      <div className={cn(COLUMN, SPLIT_REVERSED)}>
        <div className="relative pt-[30px] pb-[46px] max-sm:order-1">
          <div aria-hidden className={cn(HALO, "absolute inset-0 opacity-70")} />
          <div data-reveal="panel" className={cn(PANEL, "relative px-[26px] pt-[26px] pb-[66px] text-[13px]")}>
            <p className="text-base font-medium">Sales performance</p>
            <p className="max-w-[300px] text-muted-foreground">Daily sales; best day: Sun, Dec 20, 2026, ₱2,565.</p>
            <svg
              viewBox="0 0 560 270"
              role="img"
              aria-label="Daily sales chart, rising to ₱2,565 on December 20"
              className="mt-[18px] h-auto w-full"
            >
              <defs>
                <linearGradient id="landing-sales-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: "var(--ring)", stopOpacity: 0.55 }} />
                  <stop offset="1" style={{ stopColor: "var(--ring)", stopOpacity: 0 }} />
                </linearGradient>
              </defs>
              <path d="M52 20H550M52 72H550M52 128H550M52 230H550" className="stroke-foreground/8" />
              <g className="fill-muted-foreground text-[13px] sm:max-lg:text-lg">
                <text x="0" y="25">
                  ₱2.6K
                </text>
                <text x="0" y="77">
                  ₱2K
                </text>
                <text x="0" y="133">
                  ₱1.3K
                </text>
                <text x="0" y="235">
                  ₱0
                </text>
                <text x="52" y="260">
                  Dec 1
                </text>
                <text x="280" y="260">
                  Dec 10
                </text>
                <text x="500" y="260">
                  Dec 20
                </text>
              </g>
              <rect x="488" y="20" width="62" height="210" className="fill-ring/10" />
              <path data-reveal-dot d="M496 230 521 23V230Z" fill="url(#landing-sales-fill)" />
              <path
                data-reveal-draw
                className="stroke-landing-accent"
                pathLength={1}
                strokeDasharray={1}
                d="M52 230H496L521 23"
                fill="none"
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <circle data-reveal-dot className="fill-card stroke-primary" cx="521" cy="23" r="6" strokeWidth={3} />
            </svg>
          </div>
          <div
            data-reveal="float"
            data-landing-float="a"
            className={cn(FLOAT, "absolute -top-[26px] right-4 px-5 py-3.5 text-[13px] lg:top-0 lg:right-[90px]")}
          >
            <p className="text-muted-foreground">Total sales</p>
            <p className="text-[26px] leading-[1.3] font-medium">₱2,565</p>
          </div>
          <dl
            data-reveal="float"
            data-landing-float="b"
            className={cn(FLOAT, "absolute bottom-1.5 left-5 flex gap-7 px-5 py-3.5 text-[13px] lg:left-[90px]")}
          >
            <div>
              <dt className="text-muted-foreground">Gross profit</dt>
              <dd className="text-[26px] leading-[1.3] font-medium">₱1,634</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Low stock</dt>
              <dd className="text-[26px] leading-[1.3] font-medium">2</dd>
            </div>
          </dl>
        </div>
        <div data-reveal="text" className={SPLIT_TEXT}>
          <p className={EYEBROW}>Dashboard &amp; reports</p>
          <SectionTitle as="h3" id="reports-title">
            See the whole shift at a glance.
          </SectionTitle>
          <p className={LEAD}>
            Today&apos;s sales, gross profit and what to reorder, with reports for any period you pick. Export to Excel
            or PDF, or print.
          </p>
        </div>
      </div>
    </article>
  );
}

/**
 * Each part on its own stage: the Register (#register), any screen, the
 * stock list and the dashboard (#reports), each told with the sample café's
 * own numbers (Dec 20) and the app's real screens.
 */
export function ProductStory() {
  return (
    <section aria-labelledby="story-title" className={cn(SECTION_Y, "pb-0 lg:pb-0")}>
      <div data-reveal="text" className={cn(COLUMN, "text-center")}>
        <p className={EYEBROW}>Product story</p>
        <SectionTitle id="story-title" className="mt-3.5">
          Each part gets its own stage.
        </SectionTitle>
      </div>
      <RegisterStory />
      <AnyScreen />
      <InventoryStory />
      <ReportsStory />
    </section>
  );
}
