import type { LucideIcon } from "lucide-react";
import {
  BadgePercent,
  ChartColumn,
  ClipboardCheck,
  Coffee,
  FileDown,
  FileText,
  Keyboard,
  LayoutGrid,
  Mail,
  MessageCircleQuestionMark,
  Package,
  Printer,
  ReceiptText,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Store,
  Wallet,
  Warehouse,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";

/**
 * The sections of the home page a link can jump to, in page order. The
 * header lights the one being read (see `useActiveSection`), so the order
 * matters: a section nested in another (`#mobile`, `#inventory` and
 * `#reports` sit inside `#register`) takes over once its top passes under
 * the header.
 */
export const SECTION_IDS = ["how", "flow", "register", "mobile", "inventory", "reports", "ph", "faq"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** One entry in a menu: a section of this page (`section`) or another page (`href`). */
export type NavLink = {
  title: string;
  text: string;
  icon: LucideIcon;
} & ({ section: SectionId; href?: never } | { href: string; section?: never });

export type NavColumn = { title: string; links: NavLink[] };

/** A side panel beside a menu's columns. Each kind is drawn in `landing-header.tsx`. */
export type NavFeature = "register-demo" | "get-started" | "customize";

/**
 * A menu in the header: a trigger, two columns of links and a panel. Its
 * trigger lights while one of `sections` is being read, so each section
 * lights exactly one menu.
 *
 * Every line is a fact about the app as the page already shows it (the
 * bento, the sale steps, the product story, Made for PH, the FAQ): no
 * features, plans or prices the page doesn't back.
 */
export type NavMenu = {
  label: string;
  sections: SectionId[];
  columns: [NavColumn, NavColumn];
  feature: NavFeature;
};

export const NAV_MENUS: NavMenu[] = [
  {
    label: "Product",
    sections: ["how", "register", "mobile", "inventory", "reports"],
    columns: [
      {
        title: "Products",
        links: [
          {
            title: "Register",
            text: "Photo tiles, a live cart and one-key charge.",
            icon: ShoppingCart,
            section: "register",
          },
          {
            title: "Inventory",
            text: "Low and out-of-stock items flagged early.",
            icon: Package,
            section: "inventory",
          },
          {
            title: "Dashboard & reports",
            text: "Sales, gross profit and any period you pick.",
            icon: ChartColumn,
            section: "reports",
          },
          {
            title: "On a phone",
            text: "The full Register, sized for one hand.",
            icon: Smartphone,
            section: "mobile",
          },
        ],
      },
      {
        title: "Capability",
        links: [
          {
            title: "One system",
            text: "The same screens from the till to the stockroom.",
            icon: LayoutGrid,
            section: "how",
          },
          {
            title: "Keyboard shortcuts",
            text: "F2 to scan, F8 for discounts, F12 to charge.",
            icon: Keyboard,
            section: "register",
          },
          {
            title: "Payments",
            text: "Cash with change, GCash or card.",
            icon: Wallet,
            section: "flow",
          },
          {
            title: "Export & print",
            text: "Reports to Excel or PDF, or printed.",
            icon: FileDown,
            section: "reports",
          },
        ],
      },
    ],
    feature: "register-demo",
  },
  {
    label: "Solutions",
    sections: ["ph"],
    columns: [
      {
        title: "For your counter",
        links: [
          {
            title: "Cafés & small shops",
            text: "Photo tiles and keys for the morning rush.",
            icon: Coffee,
            section: "register",
          },
          {
            title: "Tables & pop-up stalls",
            text: "Take orders on a phone, away from the till.",
            icon: Store,
            section: "mobile",
          },
          {
            title: "More than one store",
            text: "Stock per store and warehouse, with transfers.",
            icon: Warehouse,
            section: "inventory",
          },
          {
            title: "Closing the day",
            text: "Sales, profit and what to reorder.",
            icon: ClipboardCheck,
            section: "reports",
          },
        ],
      },
      {
        title: "Made for the Philippines",
        links: [
          {
            title: "Peso & 12% VAT",
            text: "VAT worked out for VAT-registered stores.",
            icon: ReceiptText,
            section: "ph",
          },
          {
            title: "BIR receipt details",
            text: "TIN, invoice title, MIN and PTU when set.",
            icon: FileText,
            section: "ph",
          },
          {
            title: "Senior & PWD",
            text: "20% off, priced with the VAT, one key away.",
            icon: BadgePercent,
            section: "ph",
          },
          {
            title: "Thermal receipts",
            text: "Sized for 58 or 80 mm rolls.",
            icon: Printer,
            section: "ph",
          },
        ],
      },
    ],
    feature: "get-started",
  },
  {
    label: "Resources",
    sections: ["faq"],
    columns: [
      {
        title: "Help",
        links: [
          {
            title: "FAQ",
            text: "Questions owners ask before they start.",
            icon: MessageCircleQuestionMark,
            section: "faq",
          },
          {
            title: "Contact us",
            text: "Write to the Cafton team.",
            icon: Mail,
            href: ROUTES.contact,
          },
        ],
      },
      {
        title: "Legal",
        links: [
          {
            title: "Terms of Service",
            text: "What you agree to when you sign up.",
            icon: ScrollText,
            href: ROUTES.terms,
          },
          {
            title: "Privacy & cookies",
            text: "What's kept about you, and why.",
            icon: ShieldCheck,
            href: ROUTES.privacy,
          },
        ],
      },
    ],
    feature: "customize",
  },
];

/** The plain link between the menus: the one sale, step by step. */
export const HOW_IT_WORKS = { label: "How it works", section: "flow" } as const satisfies {
  label: string;
  section: SectionId;
};
