import Form from "next/form";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { COLUMN, ICON_TILE, LEAD, PANEL, PILL, SPLIT, SectionTitle } from "./landing-frame";
import { SessionLink } from "./session-cta";

const STEPS = [
  "Add your products, prices and opening stock.",
  "Ring up sales on any screen at the counter.",
  "Check the dashboard at closing.",
];

/**
 * The next step (#152): a big faint CAFTON sliding behind the heading, then
 * one card with what happens after signing up beside the start of the
 * sign-up form. It's a plain GET form to `/sign-up`: the email is filled in
 * there, and the business name waits for "Set up your business" (see
 * `rememberBusinessName`). It works before the page's JavaScript loads.
 */
export function FinalCta() {
  return (
    <section
      id="start"
      aria-labelledby="cta-title"
      className="@container relative overflow-clip bg-[radial-gradient(ellipse_60%_60%_at_50%_75%,var(--landing-haze),transparent)] pt-14 pb-24"
    >
      <p
        aria-hidden
        className="landing-slide pointer-events-none absolute inset-x-0 top-10 text-center font-heading text-[23cqw] leading-none font-semibold tracking-[-0.03em] text-landing-ghost select-none"
      >
        CAFTON
      </p>
      <div className={cn(COLUMN, "relative")}>
        <div className="landing-rise pt-10 text-center">
          <SectionTitle id="cta-title">Open your counter on Cafton POS.</SectionTitle>
          <p className={cn(LEAD, "mt-3.5")}>Set it up once, sell all day, and see how it went.</p>
        </div>
        <div
          className={cn(
            PANEL,
            SPLIT,
            "landing-zoom mx-auto mt-11 max-w-[1000px] gap-14 rounded-[22px] px-5 py-6 sm:p-10 lg:gap-14",
          )}
        >
          <ol className="grid gap-[26px] text-lg">
            {STEPS.map((step, index) => (
              <li key={step} className="landing-from-start flex items-center gap-[18px]">
                <span aria-hidden className={cn(ICON_TILE, "text-landing-accent")}>
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>

          <Form action={ROUTES.signUp} className="grid gap-4">
            <h3 className="font-heading text-2xl font-medium">Create your account</h3>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="cta-business">Business name</FieldLabel>
                <Input
                  id="cta-business"
                  name="business"
                  placeholder="Your café or shop"
                  autoComplete="organization"
                  maxLength={100}
                  className="h-12 rounded-[10px] px-4"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="cta-email">Email</FieldLabel>
                <Input
                  id="cta-email"
                  name="email"
                  type="email"
                  placeholder="you@business.ph"
                  autoComplete="email"
                  className="h-12 rounded-[10px] px-4"
                />
              </Field>
            </FieldGroup>
            <Button type="submit" className={cn(PILL, "h-12")}>
              Get started
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <SessionLink className="text-foreground underline underline-offset-4 hover:text-primary" />
            </p>
          </Form>
        </div>
      </div>
    </section>
  );
}
