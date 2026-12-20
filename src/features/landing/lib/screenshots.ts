/**
 * Screenshots of the app itself, in `public/landing/`, taken from the sample
 * café (Coffee Shop) in light mode. `width` and `height` are the files' own
 * pixel sizes, so `next/image` reserves the right space before they load.
 */
export type Screenshot = { src: string; width: number; height: number; alt: string };

export const SCREENSHOTS = {
  registerDesktop: {
    src: "/landing/register-desktop.png",
    width: 1389,
    height: 868,
    alt: "The Cafton POS Register with product photos and a cart of three items totalling ₱480",
  },
  registerTablet: {
    src: "/landing/register-tablet.png",
    width: 820,
    height: 992,
    alt: "The Register on a tablet",
  },
  registerPhone: {
    src: "/landing/register-phone.png",
    width: 500,
    height: 992,
    alt: "The Register's product grid on a phone",
  },
  currentSalePhone: {
    src: "/landing/current-sale-phone.png",
    width: 500,
    height: 992,
    alt: "The current sale on a phone, total ₱480",
  },
  dashboard: {
    src: "/landing/dashboard.png",
    width: 1389,
    height: 868,
    alt: "The dashboard showing ₱2,565 in sales and ₱1,634 gross profit",
  },
  inventory: {
    src: "/landing/inventory.png",
    width: 1389,
    height: 868,
    alt: "The inventory overview with a stock value of ₱16,459",
  },
  inventoryOverview: {
    src: "/landing/inventory-overview.png",
    width: 1103,
    height: 540,
    alt: "Inventory overview with low-stock and out-of-stock items",
  },
  reportsSummary: {
    src: "/landing/reports-summary.png",
    width: 1103,
    height: 425,
    alt: "A sales report summary with net sales and the average sale",
  },
  flowRegister: { src: "/landing/flow-register.png", width: 1103, height: 718, alt: "" },
  flowCheckout: { src: "/landing/flow-checkout.png", width: 500, height: 608, alt: "" },
  flowDashboard: { src: "/landing/flow-dashboard.png", width: 1103, height: 320, alt: "" },
} satisfies Record<string, Screenshot>;
