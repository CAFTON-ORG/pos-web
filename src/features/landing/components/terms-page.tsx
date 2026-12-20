import { ROUTES } from "@/constants/routes";
import { LegalContact, LegalFacts, LegalLink, LegalPage, LegalSection } from "./legal-page";

/**
 * When these terms last changed in substance. Keep it in step with pos-api's
 * TERMS_VERSION (the same date, as YYYY-MM-DD): that's what each person's
 * agreement records.
 */
const UPDATED = "December 20, 2026";

/**
 * The Terms of Service people agree to at sign-up and when accepting an
 * invite. A plain-language draft written from what the app does today (the
 * one-business rule, no payment processing, BIR details on receipts, staff
 * invitations, blocking by Cafton), to be reviewed by a lawyer before it's
 * relied on. Every statement about the app must stay true when the app
 * changes.
 */
export function TermsPage({ contactEmail }: { contactEmail: string | null }) {
  return (
    <LegalPage
      title="Terms of Service"
      updated={UPDATED}
      intro={
        <>
          The rules for using Cafton POS, in plain language. By creating an account or accepting an invitation, you
          agree to them and to our <LegalLink href={ROUTES.privacy}>Privacy Policy</LegalLink>.
        </>
      }
    >
      <LegalSection id="service" title="What Cafton POS is">
        <p>
          Cafton POS is a point-of-sale web app for cafés and small shops: a Register for ringing up sales, with
          inventory, purchasing, customers, staff and reports. It runs in the browser and needs an internet connection.
          It&apos;s currently free to use. If that ever changes, we&apos;ll tell you before anything is charged.
        </p>
      </LegalSection>

      <LegalSection id="account" title="Your account">
        <LegalFacts
          items={[
            {
              label: "Be accurate",
              text: "Use your real name and an email address you can read. One account is for one person.",
            },
            {
              label: "Keep it safe",
              text: "Keep your password to yourself and sign out on shared devices. You're responsible for what's done with your account.",
            },
            {
              label: "Tell us",
              text: "If you think someone else has used your account, change your password and let us know.",
            },
          ]}
        />
      </LegalSection>

      <LegalSection id="businesses" title="Businesses">
        <LegalFacts
          items={[
            {
              label: "One to start",
              text: "Every account can create one business. Another one is reviewed by Cafton first, and we'll email you once it's decided.",
            },
            {
              label: "Owners and staff",
              text: "The owner of a business decides who works in it and what each person can see and do. Owners are responsible for the people they invite.",
            },
            {
              label: "Your records",
              text: "Products, stock, sales, customers and everything else a business enters belong to that business. It's responsible for having the right to record them, including its customers' and employees' personal details, under the Data Privacy Act.",
            },
          ]}
        />
      </LegalSection>

      <LegalSection id="money" title="Payments, receipts and taxes">
        <p>
          Cafton POS records how each sale was paid (cash, GCash or card), but doesn&apos;t take or move any money:
          payments happen outside the app, between you and your customer.
        </p>
        <p>
          The app works out VAT, Senior Citizen and PWD discounts and prints your BIR details on receipts once you set
          them. You remain responsible for your own tax registration and compliance, including whether your setup meets
          BIR requirements for official receipts. Check your prices, discounts and reports before relying on them.
        </p>
      </LegalSection>

      <LegalSection id="use" title="Using it fairly">
        <p>Don&apos;t use Cafton POS to break the law, or to:</p>
        <LegalFacts
          items={[
            { label: "Break in", text: "Try to get into accounts, businesses or data that aren't yours." },
            { label: "Break it", text: "Overload, probe or attack the service, or get around its limits." },
            { label: "Resell it", text: "Sell or rent access to Cafton POS without our written agreement." },
          ]}
        />
        <p>
          We may block or delete an account that breaks these terms, or that puts the service or other people at risk.
          Where we can, we&apos;ll tell you why.
        </p>
      </LegalSection>

      <LegalSection id="availability" title="Availability and changes">
        <p>
          We work to keep Cafton POS running and your data safe, but we can&apos;t promise it will never be down, slow
          or wrong. It&apos;s provided as it is. We may change, add or remove features; if a change takes away something
          you rely on, we&apos;ll give notice where we reasonably can.
        </p>
      </LegalSection>

      <LegalSection id="liability" title="Responsibility">
        <p>
          To the extent the law allows, Cafton isn&apos;t liable for indirect losses, such as lost sales or profits,
          that come from using or being unable to use Cafton POS. Nothing here limits rights you have under Philippine
          law that can&apos;t be limited.
        </p>
      </LegalSection>

      <LegalSection id="ending" title="Leaving">
        <p>
          You can stop using Cafton POS at any time. An owner can delete a business in Settings, and you can ask us to
          delete your account. Our <LegalLink href={ROUTES.privacy}>Privacy Policy</LegalLink> explains what happens to
          the data.
        </p>
      </LegalSection>

      <LegalSection id="law" title="Law and changes to these terms">
        <p>
          These terms are governed by the laws of the Philippines. If we change them in a way that matters, we&apos;ll
          update this page and its date before the change applies. For questions, <LegalContact email={contactEmail} />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
