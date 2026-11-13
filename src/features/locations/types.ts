import type { RecordStatus } from "@/components/shared/records/use-record-filters";

export type LocationType = "STORE" | "WAREHOUSE";

/**
 * `GET /api/locations`: a store or warehouse. Admins see every location (with
 * `staffCount`); everyone else the active ones they work at. `stockedItems`
 * needs INVENTORY_VIEW and `stockValue` (centavos) COST_VIEW too.
 */
export type StockLocation = {
  id: string;
  name: string;
  code: string | null;
  type: LocationType;
  address: string | null;
  phone: string | null;
  status: RecordStatus;
  isDefault: boolean;
  createdAt: string;
  staffCount?: number;
  stockedItems?: number;
  stockValue?: number;
};

export type LocationInput = {
  name: string;
  code?: string | null;
  type: LocationType;
  address?: string | null;
  phone?: string | null;
};

export type ListLocationsParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: RecordStatus;
};

export const LOCATION_TYPES: { value: LocationType; label: string; description: string }[] = [
  { value: "STORE", label: "Store", description: "Sells: the Register can ring up sales here." },
  { value: "WAREHOUSE", label: "Warehouse", description: "Only keeps stock. No sales are rung up here." },
];

export const typeLabel = (type: LocationType) => (type === "STORE" ? "Store" : "Warehouse");
