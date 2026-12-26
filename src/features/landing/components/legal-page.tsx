import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CaftonLogo } from "@/components/shared/cafton-logo";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { GUTTER } from "./landing-frame";
import { LandingFooter } from "./landing-footer";
import { GetStartedCta } from "./session-cta";

/**
 * The frame of a legal page (Privacy & cookies, Terms of Service): the
 * landing page's look, a small header back home, one readable card, and the
 * landing footer.
 */
export function LegalPage({
  title,
  intro,
  updated,
  children,
}: {
  title: string;
  intro: ReactNode;
  /** When the page last changed in substance, as shown ("December 20, 2026"). Left out on pages that aren't terms. */
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-muted">
      <header className={cn("flex justify-center pt-[12px] sm:pt-[24px]", GUTTER)}>
        <div
          className={cn(
            "flex h-[60px] w-full items-center justify-between gap-3 rounded-full border border-border/60 bg-background/75 py-2 pr-2 pl-4 shadow-xl shadow-shade/10 backdrop-blur-md sm:pl-5",
            "max-w-[1200px]",
          )}
        >
          <Link href={ROUTES.home} className="shrink-0 rounded-xl" aria-label="Cafton POS home">
            <CaftonLogo size={32} withWordmark preload wordmarkClassName="max-[419px]:sr-only" />
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" nativeButton={false} render={<Link href={ROUTES.home} />} className="rounded-full">
              <ArrowLeft data-icon="inline-start" />
              Home
            </Button>
            <GetStartedCta arrow={false} className="rounded-full" />
          </div>
        </div>
      </header>

      <main className={cn("flex flex-1 justify-center pt-[56px] pb-[64px]", GUTTER)}>
        <article
          className={cn(
            "flex w-full max-w-[860px] flex-col gap-12 rounded-[32px] border border-border/60 bg-card/80 p-6 shadow-xl shadow-shade/5 backdrop-blur-sm max-md:backdrop-blur-none sm:p-12",
          )}
          aria-labelledby="legal-title"
        >
          <div className="flex flex-col gap-4">
            <h1 id="legal-title" className="text-[40px] leading-[1.05] font-bold tracking-tight sm:text-[52px]">
              {title}
            </h1>
            <p className="text-lg leading-relaxed text-pretty text-muted-foreground">{intro}</p>
            {updated && <p className="text-sm text-muted-foreground">Last updated {updated}</p>}
          </div>
          {children}
        </article>
      </main>

      <LandingFooter />
    </div>
  );
}

export function LegalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-[28px]">
        {title}
      </h2>
      <div className="flex flex-col gap-4 text-base leading-relaxed text-pretty text-muted-foreground">{children}</div>
    </section>
  );
}

/** A list in running text, with the label of each item in the text's own color. */
export function LegalFacts({ items }: { items: { label: string; text: ReactNode }[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map(({ label, text }) => (
        <li key={label} className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
          <span className="font-semibold text-foreground sm:w-48 sm:flex-none">{label}</span>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * How to reach us, for a sentence: "…, use our contact page or email x@y", or
 * just the contact page when no address is set.
 */
export function LegalContact({ email }: { email: string | null }) {
  const page = (
    <Link href={ROUTES.contact} className="font-medium text-primary underline underline-offset-4">
      contact page
    </Link>
  );
  return email ? (
    <>
      use our {page} or email{" "}
      <a href={`mailto:${email}`} className="font-medium text-primary underline underline-offset-4">
        {email}
      </a>
    </>
  ) : (
    <>use our {page}</>
  );
}

/** A link to another legal page, in running text. */
export function LegalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-medium text-primary underline underline-offset-4">
      {children}
    </Link>
  );
}
