import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import type { CustomizeTarget } from "../lib/customize-panel";
import { CustomizeLink } from "./customize-panel";
import { AccessibilityDemo, LayoutDemo, ThemeDemo, TypographyDemo } from "./customization-demos";
import { LandingRow, SECTION_Y, SectionHeading } from "./landing-frame";

const CARDS: { id: string; title: string; text: string; demo: ReactNode; link: { label: string; target: CustomizeTarget } }[] =
  [
    {
      id: "themes",
      title: "Themes and appearance",
      text: "Light, dark or the device's mode, with an accent color and chart colors to match. Drag the line to compare.",
      demo: <ThemeDemo />,
      link: { label: "Set the theme in Customize", target: "theme" },
    },
    {
      id: "typography",
      title: "Typography",
      text: "Seven fonts for headings and seven for everything else, so the screens read the way you like.",
      demo: <TypographyDemo />,
      link: { label: "Set the fonts in Customize", target: "fonts" },
    },
    {
      id: "layout",
      title: "Layout",
      text: "Eight styles, from boxy and dense for busy screens to soft and roomy, and the menu on whichever side suits the counter.",
      demo: <LayoutDemo />,
      link: { label: "Set the style in Customize", target: "style" },
    },
    {
      id: "accessibility",
      title: "Accessibility",
      text: "Four text sizes that grow the buttons too, the device's reduced-motion setting respected, and every control reachable by keyboard.",
      demo: <AccessibilityDemo />,
      link: { label: "Set the text size in Customize", target: "text-size" },
    },
  ];

/**
 * "A workspace that works your way" (#154): customization as the
 * differentiator, in four even cards. They replace the seven-tile bento
 * (#143) and the accessibility try-on (#142). Each card's demo is local to it;
 * its link opens Customize at that setting (#157), which is what changes the
 * page and the app.
 */
export function CustomizationSection() {
  return (
    <LandingRow
      id="customization"
      aria-labelledby="customization-title"
      innerClassName={`flex flex-col gap-8 ${SECTION_Y}`}
    >
      <SectionHeading id="customization-title" eyebrow="Make it yours" title="A workspace that works your way.">
        Customize your workspace to match your preferences and make everyday operations more comfortable. Settings are
        kept per device, so every counter can have its own.
      </SectionHeading>

      <div className="grid gap-px overflow-hidden rounded-3xl border bg-border md:grid-cols-2">
        {CARDS.map((card) => (
          <article
            key={card.id}
            aria-labelledby={`customize-${card.id}`}
            className="group/card flex min-w-0 flex-col gap-6 bg-background p-5 transition-colors duration-200 hover:bg-muted/30 motion-reduce:transition-none sm:p-6"
          >
            <div className="flex flex-col gap-2">
              <h3 id={`customize-${card.id}`} className="text-xl font-semibold tracking-tight">
                {card.title}
              </h3>
              <p className="text-pretty text-muted-foreground">{card.text}</p>
            </div>
            {card.demo}
            <CustomizeLink
              target={card.link.target}
              className="mt-auto flex w-fit items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
            >
              {card.link.label}
              <ArrowRight aria-hidden className="size-4" />
            </CustomizeLink>
          </article>
        ))}
      </div>
    </LandingRow>
  );
}
