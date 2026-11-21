import { DeviceTryOn } from "./device-try-on";
import { LandingRow, SectionHeading } from "./landing-frame";

/** The live Register (#138) in its device frame (#140): the page's main demo, right under the hero. */
export function RegisterSection() {
  return (
    <LandingRow
      id="register"
      aria-labelledby="register-title"
      className="scroll-mt-[64px]"
      innerClassName="flex flex-col gap-8 py-[48px] sm:py-[64px] lg:py-[72px]"
    >
      <SectionHeading id="register-title" eyebrow="The Register" title="Ring up a sale. Right here.">
        Tap the products, change the quantities, pick how they pay and charge it. Then try it as a phone, a tablet or a
        desktop, or drag the edge to any width in between. The products are examples, and nothing is charged.
      </SectionHeading>
      <DeviceTryOn />
    </LandingRow>
  );
}
