/** Homepage sections in the order the storefront uses until staff change it. */
export const HOMEPAGE_SECTIONS: {
  key: string;
  label: string;
  description: string;
  on: boolean;
  /** Where its content is managed */
  manage?: { href: string; label: string };
  /** Its texts are edited on the homepage screen itself */
  texts?: "points" | "heading-and-points";
}[] = [
  { key: "categories", label: "Shop by category", description: "The largest categories, with photos.", on: true, manage: { href: "/categories", label: "Categories" } },
  { key: "offers", label: "Offers", description: "Banners of the type Offer.", on: false, manage: { href: "/banners?type=OFFER", label: "Offer banners" } },
  { key: "featured", label: "Featured products", description: "Products marked as featured.", on: true, manage: { href: "/products", label: "Products" } },
  { key: "how_enquiry_works", label: "How an enquiry works", description: "The steps from product to quote.", on: true },
  { key: "new_arrivals", label: "New arrivals", description: "Products marked as new.", on: true, manage: { href: "/products", label: "Products" } },
  { key: "countries", label: "Shop by country", description: "Countries your products come from.", on: true },
  { key: "trust_bar", label: "Trust points", description: "Short reasons to trust you.", on: true, texts: "points" },
  { key: "why_choose_us", label: "Why choose us", description: "A heading and longer reasons.", on: false, texts: "heading-and-points" },
  { key: "testimonials", label: "Testimonials", description: "What your customers say.", on: false, manage: { href: "/testimonials", label: "Testimonials" } },
];

export type HomepageLayout = { key: string; enabled: boolean }[];

/** The saved order, with any section it does not mention added at the end. */
export function readHomepageLayout(value: unknown): HomepageLayout {
  const known = new Set(HOMEPAGE_SECTIONS.map((s) => s.key));
  if (!Array.isArray(value)) {
    return HOMEPAGE_SECTIONS.map((s) => ({ key: s.key, enabled: s.on }));
  }
  const saved = (value as { key?: unknown; enabled?: unknown }[])
    .filter((s) => known.has(String(s?.key)))
    .map((s) => ({ key: String(s.key), enabled: s.enabled === true }));
  const used = new Set(saved.map((s) => s.key));
  return [
    ...saved,
    ...HOMEPAGE_SECTIONS.filter((s) => !used.has(s.key)).map((s) => ({
      key: s.key,
      enabled: false,
    })),
  ];
}
