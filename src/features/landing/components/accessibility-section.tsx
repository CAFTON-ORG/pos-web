import { AccessibilityControls } from "./accessibility-controls";
import { LandingRow, SectionHeading } from "./landing-frame";

const OPTIONS = [
  {
    title: "Text size",
    text: "Four sizes, from Small to Extra large. Text, spacing and buttons grow together, so from Large up every button is easier to tap.",
  },
  {
    title: "Mode",
    text: "Light, dark, or whatever your device is set to. Every screen is drawn from the same colors in both.",
  },
  {
    title: "Reduced motion",
    text: "With reduced motion on in your device's settings, nothing slides or springs; things just appear.",
  },
  {
    title: "Keyboard",
    text: "Every control can be reached with Tab and pressed with Enter or Space, so a counter without a mouse works too.",
  },
];

/**
 * The accessibility try-on (#142), laid out like tailwindcss.com's "How it
 * works": what each option does on one side, the controls on the other. The
 * controls change this whole page, as they change the app.
 */
export function AccessibilitySection() {
  return (
    <LandingRow
      id="accessibility"
      aria-labelledby="accessibility-title"
      className="scroll-mt-[64px]"
      innerClassName="grid gap-8 py-[48px] sm:py-[64px] lg:py-[72px] lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16"
    >
      <div className="flex min-w-0 flex-col gap-8">
        <SectionHeading id="accessibility-title" eyebrow="Accessibility" title="Try it with your own eyes.">
          Everything on the right changes this whole page now, the same way it changes the app. Your picks are saved on
          this device, so the app opens the same way after you sign in.
        </SectionHeading>
        <dl className="grid gap-6 sm:grid-cols-2">
          {OPTIONS.map((option) => (
            <div key={option.title} className="flex flex-col gap-1.5">
              <dt className="font-medium">{option.title}</dt>
              <dd className="text-pretty text-muted-foreground">{option.text}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-w-0 lg:pt-[52px]">
        <AccessibilityControls />
      </div>
    </LandingRow>
  );
}
