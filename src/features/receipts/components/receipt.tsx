import { cn } from "@/lib/utils";
import { formatDateTime } from "@/features/products/lib/format";
import { toMilli } from "@/features/products/lib/quantity";
import type { StoreProfile } from "@/features/products/types";
import { formatReceiptNo, PAYMENT_LABELS, SPECIAL_LABELS, type Sale } from "@/features/register/types";

/** 14500 → "145.00": receipts show the peso sign only on the total. */
const amount = (centavos: number) =>
  (centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STATUS_STAMP: Partial<Record<Sale["status"], string>> = {
  VOIDED: "*** VOIDED ***",
  REFUNDED: "*** REFUNDED ***",
  PARTIALLY_REFUNDED: "*** PARTIALLY REFUNDED ***",
};

/**
 * A sale as a thermal-printer receipt: monospace, one narrow column. Used both
 * for printing (see useReceiptPrinter) and as the on-screen preview.
 */
export function Receipt({
  sale,
  store,
  paperWidth,
  reprint = false,
  className,
}: {
  sale: Sale;
  store: StoreProfile;
  paperWidth: 58 | 80;
  reprint?: boolean;
  className?: string;
}) {
  const stamp = STATUS_STAMP[sale.status];
  const special = sale.specialDiscount;
  const lineDiscounts = sale.items.reduce((sum, i) => sum + i.lineDiscount, 0);
  const specialDiscounts = sale.items.reduce((sum, i) => sum + i.specialDiscount, 0);

  return (
    <div
      className={cn(
        "bg-white font-mono leading-snug text-black",
        // The printable width of each roll, leaving the printer's margins.
        paperWidth === 58 ? "w-[48mm] text-[10px]" : "w-[72mm] text-[11.5px]",
        className,
      )}
    >
      <div className="text-center">
        <div className="text-[1.25em] font-bold">{store.name}</div>
        {store.address && <div className="whitespace-pre-line">{store.address}</div>}
        {store.tin && (
          <div>
            {sale.vatRegistered ? "VAT Reg TIN" : "Non-VAT Reg TIN"}: {store.tin}
          </div>
        )}
        {store.phone && <div>Tel: {store.phone}</div>}
        {reprint && <div className="mt-1 font-bold">REPRINT</div>}
        {stamp && <div className="mt-1 font-bold">{stamp}</div>}
      </div>

      <Divider />
      <Line left={`Receipt #${formatReceiptNo(sale.receiptNo)}`} />
      <Line left={formatDateTime(sale.createdAt)} />
      <Line left={`Cashier: ${sale.cashier.name}`} />
      <Divider />

      {sale.items.map((item) => (
        <div key={item.id} className="mb-1">
          <div className="break-words">
            {item.productName}
            {item.variantName !== "Regular" && ` ${item.variantName}`}
            {item.specialDiscount > 0 && special && ` (${special.type === "SENIOR" ? "SC" : "PWD"})`}
          </div>
          <Line
            left={`  ${item.quantity} ${item.unitSymbol} x ${amount(item.unitPrice)}`}
            right={amount(lineGross(item.quantity, item.unitPrice))}
          />
          {item.lineDiscount > 0 && <Line left="  Less discount" right={`-${amount(item.lineDiscount)}`} />}
        </div>
      ))}

      <Divider />
      <Line left="Subtotal" right={amount(sale.subtotal)} />
      {sale.lessVat > 0 && <Line left="Less VAT" right={`-${amount(sale.lessVat)}`} />}
      {specialDiscounts > 0 && special && (
        <Line left={`Less ${special.type === "SENIOR" ? "SC" : "PWD"} disc 20%`} right={`-${amount(specialDiscounts)}`} />
      )}
      {lineDiscounts > 0 && <Line left="Less item discounts" right={`-${amount(lineDiscounts)}`} />}
      {sale.orderDiscount > 0 && (
        <Line left={`Less discount (${sale.orderDiscountReason})`} right={`-${amount(sale.orderDiscount)}`} />
      )}
      <div className="my-1 flex justify-between text-[1.2em] font-bold">
        <span>TOTAL</span>
        <span>₱{amount(sale.total)}</span>
      </div>

      {sale.payments.map((payment, i) => (
        <Line
          key={i}
          left={`${PAYMENT_LABELS[payment.method]}${payment.reference ? ` #${payment.reference}` : ""}`}
          right={amount(payment.amount)}
        />
      ))}
      <Line left="Change" right={amount(sale.change)} />

      {sale.vatRegistered && (
        <>
          <Divider />
          <Line left="VATable Sales" right={amount(sale.vatableSales)} />
          <Line left="VAT (12%)" right={amount(sale.vatAmount)} />
          <Line left="VAT-Exempt Sales" right={amount(sale.vatExemptSales)} />
          <Line left="Zero-Rated Sales" right={amount(0)} />
        </>
      )}

      {special && (
        <>
          <Divider />
          <div>{SPECIAL_LABELS[special.type]} discount</div>
          <div>ID No.: {special.idNumber}</div>
          <div>Name: {special.name}</div>
          <div className="mt-3">Signature: ____________________</div>
        </>
      )}

      {sale.refunds.length > 0 && (
        <>
          <Divider />
          {sale.refunds.map((refund) => (
            <Line key={refund.id} left={`Refund ${formatDateTime(refund.createdAt)}`} right={`-${amount(refund.amount)}`} />
          ))}
        </>
      )}
      {sale.voided && (
        <>
          <Divider />
          <div>Voided {formatDateTime(sale.voided.at)}</div>
          {sale.voided.reason && <div>Reason: {sale.voided.reason}</div>}
        </>
      )}

      {store.receiptFooter && (
        <>
          <Divider />
          <div className="whitespace-pre-line text-center">{store.receiptFooter}</div>
        </>
      )}
    </div>
  );
}

/** quantity × price before any discount, rounded half-up the way pos-api priced it. */
function lineGross(quantity: string, unitPrice: number) {
  return Math.floor((2 * toMilli(quantity) * unitPrice + 1000) / 2000);
}

function Line({ left, right }: { left: string; right?: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="min-w-0 break-words">{left}</span>
      {right !== undefined && <span className="shrink-0 tabular-nums">{right}</span>}
    </div>
  );
}

function Divider() {
  return <div className="my-1 border-t border-dashed border-black" />;
}
