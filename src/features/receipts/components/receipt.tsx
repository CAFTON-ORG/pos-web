import { cn } from "@/lib/utils";
import { formatDateTime } from "@/features/products/lib/format";
import { toMilli } from "@/features/products/lib/quantity";
import type { StoreProfile } from "@/features/products/types";
import { formatReceiptNo, PAYMENT_LABELS, SPECIAL_LABELS, type Sale } from "@/features/register/types";
import { code128C } from "../lib/code128";

/** The parts of a receipt the store writes, which a preview can point out while one is being edited. */
export type ReceiptPart =
  | "logo"
  | "name"
  | "address"
  | "tin"
  | "phone"
  | "receiptHeader"
  | "machineId"
  | "serialNo"
  | "invoiceTitle"
  | "invoiceNotice"
  | "providerDetails"
  | "ptuNo"
  | "ptuDateIssued"
  | "showZeroRated"
  | "receiptFooter";

/** What prints at the bottom when the store hasn't written its own message. */
export const DEFAULT_RECEIPT_FOOTER = "Thank you! Please come again.";

/** 14500 → "145.00": receipts show the peso sign only on the total. */
const amount = (centavos: number) =>
  (centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const STATUS_STAMP: Partial<Record<Sale["status"], string>> = {
  VOIDED: "VOIDED",
  REFUNDED: "REFUNDED",
  PARTIALLY_REFUNDED: "PARTIALLY REFUNDED",
};

/** Counted units (no decimals) read as plain numbers; anything weighed or measured keeps its unit. */
const counted = (quantity: string) => !quantity.includes(".");

/**
 * A sale as a thermal-printer receipt: monospace, one narrow column. Used both
 * for printing (see useReceiptPrinter) and as the on-screen preview.
 *
 * Items are a three-column table (QTY · ITEM · AMOUNT) so amounts line up;
 * each item's discounts sit under it, so a line reads gross → less → net.
 */
export function Receipt({
  sale,
  store,
  paperWidth,
  reprint = false,
  sample = false,
  highlight,
  className,
}: {
  sale: Sale;
  store: StoreProfile;
  paperWidth: 58 | 80;
  reprint?: boolean;
  /** A preview or test print: marked so it can't pass for a real receipt. */
  sample?: boolean;
  /**
   * Previews only: the part being edited, outlined (null: none right now). When given at all, every
   * part is marked so the outline fades between them; left out (printing, the Register), nothing is.
   */
  highlight?: ReceiptPart | null;
  className?: string;
}) {
  const narrow = paperWidth === 58;
  const special = sale.specialDiscount;
  const specialShort = special && (special.type === "SENIOR" ? "SC" : "PWD");
  const lineDiscounts = sale.items.reduce((sum, i) => sum + i.lineDiscount, 0);
  const specialDiscounts = sale.items.reduce((sum, i) => sum + i.specialDiscount, 0);
  const paidCash = sale.payments.some((p) => p.method === "CASH");
  const pieces = sale.items.filter((i) => counted(i.quantity)).reduce((sum, i) => sum + Number(i.quantity), 0);
  // Said at the top and again at the bottom, so a torn or folded receipt still shows it.
  const stamps = [sample && "SAMPLE · NOT A RECEIPT", reprint && "REPRINT", STATUS_STAMP[sale.status]].filter(
    (s): s is string => !!s,
  );
  // Under a title like "SALES INVOICE", the number is just "No."; "Receipt #" would contradict it.
  const numberLabel = store.invoiceTitle ? "No. " : "Receipt #";
  const registration = store.invoiceNotice || store.providerDetails || store.ptuNo || store.ptuDateIssued;
  const at = (part: ReceiptPart) =>
    highlight === undefined ? {} : { "data-receipt-part": part, ...(highlight === part && { "data-highlighted": true }) };

  return (
    <div
      className={cn(
        "bg-white font-mono leading-snug text-black",
        // The printable width of each roll, leaving the printer's margins.
        narrow ? "w-[48mm] text-[10px]" : "w-[72mm] text-[11.5px]",
        // The receipt is always white paper whatever the theme, so its preview highlight has a fixed color.
        // Each part holds the highlight behind it at opacity 0; the edited one fades it in (opacity only).
        // eslint-disable-next-line no-restricted-syntax
        "[&_div[data-receipt-part]]:relative [&_div[data-receipt-part]]:isolate [&_div[data-receipt-part]]:after:pointer-events-none [&_div[data-receipt-part]]:after:absolute [&_div[data-receipt-part]]:after:-inset-0.5 [&_div[data-receipt-part]]:after:-z-10 [&_div[data-receipt-part]]:after:rounded-xs [&_div[data-receipt-part]]:after:bg-sky-100 [&_div[data-receipt-part]]:after:outline-2 [&_div[data-receipt-part]]:after:outline-sky-600 [&_div[data-receipt-part]]:after:opacity-0 [&_div[data-receipt-part]]:after:transition-opacity [&_div[data-receipt-part]]:after:duration-200",
        // Two attributes, so it outranks the opacity-0 above whatever order the CSS comes out in.
        "[&_div[data-receipt-part][data-highlighted]]:after:opacity-100",
        // An image can't hold a ::after, so the logo is outlined directly.
        // eslint-disable-next-line no-restricted-syntax
        "[&_img[data-highlighted]]:rounded-xs [&_img[data-highlighted]]:outline-2 [&_img[data-highlighted]]:outline-offset-1 [&_img[data-highlighted]]:outline-sky-600",
        className,
      )}
    >
      <div className="text-center">
        {store.logoUrl && (
          // Already black and white at the printer's dots (see prepareLogo); next/image adds nothing here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            {...at("logo")}
            src={store.logoUrl}
            alt=""
            className={cn("mx-auto mb-1 h-auto object-contain [image-rendering:pixelated]", narrow ? "max-w-[40mm]" : "max-w-[48mm]")}
          />
        )}
        <div {...at("name")} className="text-[1.4em] leading-tight font-bold">{store.name}</div>
        {store.address && <div {...at("address")} className="whitespace-pre-line">{store.address}</div>}
        {store.tin && (
          <div {...at("tin")}>
            {sale.vatRegistered ? "VAT Reg TIN" : "Non-VAT Reg TIN"}: {store.tin}
          </div>
        )}
        {store.phone && <div {...at("phone")}>Tel: {store.phone}</div>}
        {store.receiptHeader && <div {...at("receiptHeader")} className="whitespace-pre-line">{store.receiptHeader}</div>}
        {/* The machine's registration goes at the top of a POS invoice. */}
        {store.machineId && <div {...at("machineId")}>MIN: {store.machineId}</div>}
        {store.serialNo && <div {...at("serialNo")}>{narrow ? "SN" : "Serial No."}: {store.serialNo}</div>}
        {store.invoiceTitle && <div {...at("invoiceTitle")} className="mt-1 text-[1.15em] font-bold">{store.invoiceTitle}</div>}
      </div>
      <Stamps stamps={stamps} />

      <Divider />
      {narrow ? (
        <>
          <Line left={`${numberLabel}${formatReceiptNo(sale.receiptNo)}`} />
          <Line left={formatDateTime(sale.createdAt)} />
        </>
      ) : (
        <Line left={`${numberLabel}${formatReceiptNo(sale.receiptNo)}`} right={formatDateTime(sale.createdAt)} />
      )}
      <Line left={`Cashier: ${sale.cashier.name}`} />
      {sale.customer && <Line left={`Customer: ${sale.customer.name}`} />}
      <Divider />

      {/* One grid for every item, so the QTY and AMOUNT columns are as wide as their widest entry. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2">
        <span className="font-bold">QTY</span>
        <span className="font-bold">ITEM</span>
        <span className="text-right font-bold">AMOUNT</span>
        {sale.items.map((item) => {
          const gross = lineGross(item.quantity, item.unitPrice);
          const qty = counted(item.quantity) ? item.quantity : `${item.quantity}${item.unitSymbol}`;
          return (
            <div key={item.id} className="col-span-3 mt-1 grid grid-cols-subgrid">
              <span className="text-right tabular-nums">{qty}</span>
              <span className="break-words">
                {item.productName}
                {item.variantName !== "Regular" && ` ${item.variantName}`}
              </span>
              <span className="text-right tabular-nums">{amount(gross)}</span>
              {/* What was chosen, under the item; the unit price below already includes it. */}
              {item.modifiers?.map((m) => (
                <SubRow key={m.id} label={`+ ${m.name}${m.priceDelta > 0 ? ` (${amount(m.priceDelta)})` : ""}`} />
              ))}
              {/* The unit price only says something new when it isn't one of a counted item. */}
              {(item.quantity !== "1" || !counted(item.quantity)) && (
                <SubRow
                  label={`@ ${amount(item.unitPrice)}${counted(item.quantity) ? "" : `/${item.unitSymbol}`}`}
                />
              )}
              {item.lineDiscount > 0 && <SubRow label="Less discount" value={`-${amount(item.lineDiscount)}`} />}
              {item.specialDiscount > 0 && specialShort && (
                <SubRow label={`Less ${specialShort} 20%`} value={`-${amount(item.specialDiscount)}`} />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-1">
        {sale.items.length === 1 ? "1 item" : `${sale.items.length} items`}
        {pieces > sale.items.length && `, ${pieces} pcs`}
      </div>

      <Divider />
      <Line left="Subtotal" right={amount(sale.subtotal)} />
      {sale.lessVat > 0 && <Line left="Less VAT" right={`-${amount(sale.lessVat)}`} />}
      {specialDiscounts > 0 && specialShort && (
        <Line left={`Less ${specialShort} disc 20%`} right={`-${amount(specialDiscounts)}`} />
      )}
      {lineDiscounts > 0 && <Line left={narrow ? "Less item disc" : "Less item discounts"} right={`-${amount(lineDiscounts)}`} />}
      {sale.orderDiscount > 0 && (
        <Line left={`Less discount (${sale.orderDiscountReason})`} right={`-${amount(sale.orderDiscount)}`} />
      )}
      <div className="my-1 border-t-2 border-black" />
      <Big left="TOTAL" right={`₱${amount(sale.total)}`} />

      <div className="mt-1">
        {sale.payments.map((payment, i) => (
          <Line
            key={i}
            left={`${PAYMENT_LABELS[payment.method]}${payment.reference ? ` #${payment.reference}` : ""}`}
            right={amount(payment.amount)}
          />
        ))}
      </div>
      {/* Change only means something when cash was handed over. */}
      {paidCash && <Big left="CHANGE" right={amount(sale.change)} />}

      {sale.vatRegistered && (
        <>
          <Divider />
          <Line left={narrow ? "VATable" : "VATable Sales"} right={amount(sale.vatableSales)} />
          <Line left="VAT (12%)" right={amount(sale.vatAmount)} />
          <Line left={narrow ? "VAT-Exempt" : "VAT-Exempt Sales"} right={amount(sale.vatExemptSales)} />
          {/* The store never has any; whether the line must still show is the store's call (Settings). */}
          {store.showZeroRated && (
            <div {...at("showZeroRated")}>
              <Line left={narrow ? "Zero-Rated" : "Zero-Rated Sales"} right={amount(0)} />
            </div>
          )}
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

      {/* The permit and the POS provider go at the bottom of a POS invoice. */}
      {registration && (
        <>
          <Divider />
          <div className="text-center">
            {store.invoiceNotice && <div {...at("invoiceNotice")} className="font-bold whitespace-pre-line">{store.invoiceNotice}</div>}
            {store.providerDetails && <div {...at("providerDetails")} className="whitespace-pre-line">{store.providerDetails}</div>}
            {store.ptuNo && <div {...at("ptuNo")}>PTU No.: {store.ptuNo}</div>}
            {store.ptuDateIssued && <div {...at("ptuDateIssued")}>Date Issued: {store.ptuDateIssued}</div>}
          </div>
        </>
      )}

      <Divider />
      <div {...at("receiptFooter")} className="whitespace-pre-line text-center">{store.receiptFooter ?? DEFAULT_RECEIPT_FOOTER}</div>
      {/* Scanned on the Sales page to find this sale for a refund or reprint. */}
      <ReceiptBarcode receiptNo={formatReceiptNo(sale.receiptNo)} />
      <Stamps stamps={stamps} />
    </div>
  );
}

// 0.375 mm per module is 3 dots on a 203 dpi printer: crisp, and easy for any scanner.
const MODULE_MM = 0.375;
const QUIET_MODULES = 10;

function ReceiptBarcode({ receiptNo }: { receiptNo: string }) {
  const { bars, width } = code128C(receiptNo);
  const total = width + QUIET_MODULES * 2;
  return (
    <div className="mt-2 flex flex-col items-center">
      <svg
        role="img"
        aria-label={`Barcode of receipt ${receiptNo}`}
        viewBox={`0 0 ${total} 30`}
        width={`${total * MODULE_MM}mm`}
        height="10mm"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
      >
        {bars.map(([x, w]) => (
          <rect key={x} x={x + QUIET_MODULES} width={w} height={30} fill="#000" />
        ))}
      </svg>
      <div className="tracking-widest">{receiptNo}</div>
    </div>
  );
}

/** quantity × price before any discount, rounded half-up the way pos-api priced it. */
function lineGross(quantity: string, unitPrice: number) {
  return Math.floor((2 * toMilli(quantity) * unitPrice + 1000) / 2000);
}

function Stamps({ stamps }: { stamps: string[] }) {
  if (stamps.length === 0) return null;
  return (
    <div className="mt-1 border border-black py-0.5 text-center font-bold">
      {stamps.map((stamp) => (
        <div key={stamp}>*** {stamp} ***</div>
      ))}
    </div>
  );
}

/** A line under an item, in the ITEM and AMOUNT columns. */
function SubRow({ label, value }: { label: string; value?: string }) {
  return (
    <>
      <span />
      <span className="pl-2">{label}</span>
      <span className="text-right tabular-nums">{value}</span>
    </>
  );
}

function Line({ left, right }: { left: string; right?: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="min-w-0 break-words">{left}</span>
      {right !== undefined && <span className="shrink-0 tabular-nums">{right}</span>}
    </div>
  );
}

/** TOTAL and CHANGE: the two numbers the customer looks for. */
function Big({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex justify-between gap-2 text-[1.25em] font-bold">
      <span>{left}</span>
      <span className="tabular-nums">{right}</span>
    </div>
  );
}

function Divider() {
  return <div className="my-1 border-t border-dashed border-black" />;
}
