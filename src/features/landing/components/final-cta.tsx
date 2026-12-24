import Form from "next/form";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { GUTTER } from "./landing-frame";
import { Reveal } from "./reveal";
import { SessionLink } from "./session-cta";

const STEPS = [
  "Add your products, prices and opening stock.",
  "Ring up sales on any screen at the counter.",
  "Check the dashboard at closing.",
];

/**
 * The next step (#152): what happens after signing up, beside the start of
 * the sign-up form. It's a plain GET form to `/sign-up`: the email is filled
 * in there, and the business name waits for "Set up your business" (see
 * `rememberBusinessName`). It works before the page's JavaScript loads.
 */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className={cn("flex justify-center pt-[56px]", GUTTER)}>
      <Reveal className="flex w-full max-w-[1200px] flex-wrap items-center gap-12 rounded-[36px] bg-primary p-5 text-primary-foreground sm:p-14">
        <div className="min-w-0 flex-[1_1_380px]">
          <h2
            id="cta-title"
            className="mb-4 text-[34px] leading-[1.05] font-bold tracking-tight text-balance sm:text-[50px]"
          >
            Open your counter on Cafton POS.
          </h2>
          <p className="mb-7 text-[17px] leading-relaxed text-primary-foreground/80">
            Set it up once, sell all day, and see how it went.
          </p>
          <ol className="flex flex-col gap-3.5 text-base">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-3.5">
                <span
                  aria-hidden
                  className="flex size-[30px] flex-none items-center justify-center rounded-full bg-primary-foreground/15 text-sm font-semibold"
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <Form
          action={ROUTES.signUp}
          className="flex min-w-0 flex-[1_1_360px] flex-col gap-4 rounded-3xl bg-card p-5 text-card-foreground sm:p-7 shadow-2xl shadow-shade/30"
        >
          <h3 className="text-[22px] font-semibold">Create your account</h3>
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="cta-business">Business name</FieldLabel>
              <Input
                id="cta-business"
                name="business"
                placeholder="Your café or shop"
                autoComplete="organization"
                maxLength={100}
                className="h-11"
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
                className="h-11"
              />
            </Field>
          </FieldGroup>
          <Button type="submit" size="lg" className="mt-1 h-12 rounded-full text-base">
            Get started
          </Button>
          <p className="text-center text-[13px] text-muted-foreground">
            Already have an account?{" "}
            <SessionLink className="font-medium text-primary underline-offset-4 hover:underline" />
          </p>
        </Form>
      </Reveal>
    </section>
  );
}
