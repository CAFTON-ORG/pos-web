import Link from "next/link";
import { BookOpen, Mail, ShieldCheck } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ROUTES } from "@/constants/routes";
import { ContactForm } from "./contact-form";
import { LegalPage } from "./legal-page";

const LINK = "font-medium text-foreground underline underline-offset-4";

/**
 * Contact (`/contact`): the form that emails Cafton, and the other ways to
 * get an answer. The address under it comes from PRIVACY_CONTACT_EMAIL, the
 * same one the legal pages show; without it, the form is the only way.
 */
export function ContactPage({ contactEmail }: { contactEmail: string | null }) {
  return (
    <LegalPage
      title="Contact us"
      intro="Questions, help with the app, a request about your data, or anything else: send us a message and we'll reply by email."
    >
      <ContactForm />

      <Separator />

      <ul className="grid gap-6 text-sm sm:grid-cols-3">
        <li className="flex flex-col gap-2">
          <BookOpen aria-hidden className="size-5 text-muted-foreground" />
          <span className="font-semibold">Quick answers</span>
          <span className="text-muted-foreground">
            Tablets, GCash, receipts and stores are covered in the{" "}
            <Link href="/#faq" className={LINK}>
              FAQ
            </Link>
            .
          </span>
        </li>
        <li className="flex flex-col gap-2">
          <ShieldCheck aria-hidden className="size-5 text-muted-foreground" />
          <span className="font-semibold">Your data</span>
          <span className="text-muted-foreground">
            To see, correct or delete what we keep, pick &ldquo;Privacy or my data&rdquo; above. See our{" "}
            <Link href={ROUTES.privacy} className={LINK}>
              Privacy Policy
            </Link>
            .
          </span>
        </li>
        <li className="flex flex-col gap-2">
          <Mail aria-hidden className="size-5 text-muted-foreground" />
          <span className="font-semibold">Email</span>
          <span className="text-muted-foreground">
            {contactEmail ? (
              <>
                Prefer your own email app? Write to{" "}
                <a href={`mailto:${contactEmail}`} className={`${LINK} break-all`}>
                  {contactEmail}
                </a>
                .
              </>
            ) : (
              "Already talking to us? Reply to any email Cafton POS has sent you."
            )}
          </span>
        </li>
      </ul>
    </LegalPage>
  );
}
