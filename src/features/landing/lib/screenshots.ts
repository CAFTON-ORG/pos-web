/**
 * Screenshots of the app itself, in `public/landing/`, taken from the sample
 * café (Coffee Shop) in light mode. `width` and `height` are the files' own
 * pixel sizes, so `next/image` reserves the right space before they load.
 *
 * Phone shots are 500 px wide and tablet shots 820 px, the app as it lays out
 * on those screens; desktop shots are 1389 px wide. The rest are crops of one
 * of those (a section of a page, for the smaller cards).
 */
export type Screenshot = { src: string; width: number; height: number; alt: string };

/**
 * One screen of the app as each kind of device shows it. The landing page
 * draws the version for the visitor's screen: `phone` below 40rem (Tailwind's
 * `sm`), `tablet` below 64rem (`lg`), `desktop` from there up. A missing
 * version falls back to the next larger one. `alt` fits every version, since
 * one `<img>` carries it whichever file loads.
 */
export type DeviceShots = { desktop: Screenshot; tablet?: Screenshot; phone?: Screenshot; alt: string };

/** The screen widths `DeviceShots` switch at, in rem like Tailwind's breakpoints, so frames and files agree. */
export const PHONE_MEDIA = "(width < 40rem)";
export const TABLET_MEDIA = "(width < 64rem)";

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

  dashboardTablet: { src: "/landing/dashboard-tablet.png", width: 820, height: 992, alt: "" },
  dashboardPhone: { src: "/landing/dashboard-phone.png", width: 500, height: 992, alt: "" },
  inventoryTablet: { src: "/landing/inventory-tablet.png", width: 820, height: 992, alt: "" },
  inventoryPhone: { src: "/landing/inventory-phone.png", width: 500, height: 992, alt: "" },
  inventoryOverviewTablet: { src: "/landing/inventory-overview-tablet.png", width: 708, height: 540, alt: "" },
  inventoryOverviewPhone: { src: "/landing/inventory-overview-phone.png", width: 484, height: 430, alt: "" },
  reportsSummaryTablet: { src: "/landing/reports-summary-tablet.png", width: 696, height: 564, alt: "" },
  reportsSummaryPhone: { src: "/landing/reports-summary-phone.png", width: 472, height: 580, alt: "" },
} satisfies Record<string, Screenshot>;

const S = SCREENSHOTS;

/** The screens the landing page shows, each in its phone, tablet and desktop versions. */
export const DEVICE_SHOTS = {
  register: {
    desktop: S.registerDesktop,
    tablet: S.registerTablet,
    phone: S.registerPhone,
    alt: "The Cafton POS Register with product photos and a cart of three items totalling ₱480",
  },
  /** The bento's Register card: a tablet on larger screens, the phone layout on a phone. */
  registerTabletUp: {
    desktop: S.registerTablet,
    phone: S.registerPhone,
    alt: "The Register's product grid with photos by category",
  },
  /** The bento's phone card: on a phone, where the Register card above already shows the grid, the current sale. */
  phoneCard: {
    desktop: S.registerPhone,
    phone: S.currentSalePhone,
    alt: "The Register on a phone",
  },
  dashboard: {
    desktop: S.dashboard,
    tablet: S.dashboardTablet,
    phone: S.dashboardPhone,
    alt: "The dashboard showing today's sales, gross profit and stock",
  },
  inventory: {
    desktop: S.inventory,
    tablet: S.inventoryTablet,
    phone: S.inventoryPhone,
    alt: "The inventory overview with stock on hand, low-stock items and stock value",
  },
  inventoryOverview: {
    desktop: S.inventoryOverview,
    tablet: S.inventoryOverviewTablet,
    phone: S.inventoryOverviewPhone,
    alt: "Inventory overview with low-stock and out-of-stock items",
  },
  reportsSummary: {
    desktop: S.reportsSummary,
    tablet: S.reportsSummaryTablet,
    phone: S.reportsSummaryPhone,
    alt: "A sales report summary with net sales and the average sale",
  },
  flowRegister: { desktop: S.flowRegister, tablet: S.registerTablet, phone: S.registerPhone, alt: "" },
  flowCheckout: { desktop: S.flowCheckout, alt: "" },
  flowInventory: {
    desktop: S.inventoryOverview,
    tablet: S.inventoryOverviewTablet,
    phone: S.inventoryOverviewPhone,
    alt: "",
  },
  flowDashboard: { desktop: S.flowDashboard, tablet: S.dashboardTablet, phone: S.dashboardPhone, alt: "" },
} satisfies Record<string, DeviceShots>;

/**
 * Crops of the app's screens for How it works (the redesign's stage), each
 * from the sample café on a desktop: the Register's grid and sale, one tapped
 * tile, the current sale, the stock list, the dashboard's cards and the sales
 * summary. In `public/landing/flow/`.
 */
export const FLOW_SHOTS = {
  register: {
    src: "/landing/flow/register.jpg",
    width: 1100,
    height: 704,
    alt: "The Register: product photos, the barcode search and the current sale",
  },
  tapTile: { src: "/landing/flow/tap-tile.jpg", width: 166, height: 210, alt: "" },
  currentSale: {
    src: "/landing/flow/current-sale.png",
    width: 498,
    height: 606,
    alt: "The current sale with its total of ₱480 and the Charge button",
  },
  stockList: {
    src: "/landing/flow/stock-list.png",
    width: 1100,
    height: 537,
    alt: "Stock on hand by item, with low-stock and out-of-stock items flagged",
  },
  dashboardCards: {
    src: "/landing/flow/dashboard-cards.png",
    width: 1100,
    height: 317,
    alt: "Today's sales, gross profit, inventory value and low stock",
  },
  salesSummary: {
    src: "/landing/flow/sales-summary.png",
    width: 1100,
    height: 422,
    alt: "The sales summary: 5 sales, ₱2,565.00 net, ₱513.00 average sale",
  },
} satisfies Record<string, Screenshot>;

/** A short looping recording of the Register, one version per kind of device. */
export type DemoVideo = { src: string; poster: string; width: number; height: number };

/**
 * The Register demo: the app's loading screen, then products tapped in the
 * Coffee Shop's Register land in the sale and the total grows. About 10
 * seconds, silent, H.264 MP4 so it plays in every browser. The poster is the
 * loading screen, which the loop opens on.
 */
export const REGISTER_DEMO: { desktop: DemoVideo; tablet: DemoVideo; phone: DemoVideo; alt: string } = {
  desktop: {
    src: "/landing/register-demo-desktop.mp4",
    poster: "/landing/register-demo-desktop.jpg",
    width: 1388,
    height: 868,
  },
  tablet: {
    src: "/landing/register-demo-tablet.mp4",
    poster: "/landing/register-demo-tablet.jpg",
    width: 820,
    height: 992,
  },
  phone: {
    src: "/landing/register-demo-phone.mp4",
    poster: "/landing/register-demo-phone.jpg",
    width: 500,
    height: 992,
  },
  alt: "A sale on the Cafton POS Register: tapping product photos adds each item to the cart and the total goes up",
};
