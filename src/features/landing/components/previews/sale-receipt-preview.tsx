import { Receipt } from "@/features/receipts/components/receipt";
import { CAFE_SALE, RECEIPT_STORE } from "../../lib/sample-cafe";

/**
 * The receipt the Register prints for the example café's sale (#149): the
 * app's own thermal receipt, 58 mm, with the store's BIR details and the VAT
 * lines. Black on white whatever the theme, like the paper.
 */
export function SaleReceiptPreview() {
  return (
    <div className="flex h-full justify-center bg-muted/40 px-4 pt-4">
      <Receipt sale={CAFE_SALE} store={RECEIPT_STORE} paperWidth={58} sample className="h-fit shrink-0 shadow-md" />
    </div>
  );
}
