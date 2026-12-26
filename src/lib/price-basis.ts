/** Catalogue prices are FOB in USD, per the unit chosen for each product. */
export const PRICE_TERM = "FOB";
export const PRICE_TERM_LONG = "Free on Board";
export const DEFAULT_PRICE_UNIT = "Ton";

/** Offered until a unit is added; the full list is then kept in settings. */
export const DEFAULT_PRICE_UNITS = [
  DEFAULT_PRICE_UNIT,
  "KG",
  "GM",
  "Litre",
  "ML",
  "PCS",
  "Dozen",
  "Pack",
  "Box",
  "Carton",
  "Bag",
  "Pallet",
  "FCL",
];

export function priceUnitOf(row: Record<string, unknown>): string {
  return String(row.priceUnit ?? DEFAULT_PRICE_UNIT);
}
