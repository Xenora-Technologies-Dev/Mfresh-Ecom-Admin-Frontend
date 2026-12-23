"use client";

import { Input, Label, Textarea } from "@/components/ui/input";

/** Raw Product.specifications; imported values can be numbers. */
export type ProductSpecs = Record<string, unknown>;

const SECTIONS: {
  title: string;
  fields: {
    key: string;
    /** Name of the same detail in the Excel product import */
    excelKey?: string;
    label: string;
    placeholder?: string;
    multiline?: boolean;
  }[];
}[] = [
  {
    title: "Product Details",
    fields: [
      { key: "brand", excelKey: "Brand", label: "Brand", placeholder: "e.g. M Fresh" },
      {
        key: "species",
        excelKey: "Type / Species",
        label: "Type / Species",
        placeholder: "e.g. Vannamei",
      },
      { key: "varietyName", excelKey: "Variety", label: "Variety Name", placeholder: "e.g. Standard White" },
      { key: "productCode", excelKey: "M Fresh Code", label: "Product Code", placeholder: "e.g. FV00438" },
      { key: "cultivationType", label: "Cultivation Type", placeholder: "e.g. Processed" },
      { key: "grade", label: "Grade", placeholder: "e.g. A" },
      { key: "shelfLife", label: "Shelf Life", placeholder: "e.g. 90 days" },
    ],
  },
  {
    title: "About the Variety",
    fields: [
      {
        key: "aboutVariety",
        label: "About the Variety",
        placeholder: "Short description of the variety",
        multiline: true,
      },
    ],
  },
  {
    title: "Stock Dimensions",
    fields: [
      {
        key: "packSize",
        excelKey: "Pack / Unit Size",
        label: "Pack / Unit Size",
        placeholder: "e.g. 10 x 1 kg",
      },
      { key: "packagingType", excelKey: "Packaging Type", label: "Packaging Type", placeholder: "e.g. Carton" },
      { key: "packagingWeight", label: "Packaging Weight", placeholder: "e.g. 19.44" },
      { key: "unitsPerPackaging", label: "Units per Packaging", placeholder: "e.g. 360" },
      { key: "packagingPerTon", label: "Packaging Qty per Ton", placeholder: "e.g. 51.4" },
      {
        key: "packagingPerContainer",
        label: "Packaging Qty per Container",
        placeholder: "e.g. 1312",
      },
    ],
  },
  {
    title: "Quick Details",
    fields: [
      { key: "pricePerKg", label: "Price per Kg", placeholder: "e.g. 2.2" },
      { key: "pricePerPackaging", label: "Price per Packaging", placeholder: "e.g. 37.97" },
      { key: "sellingRange", label: "Selling Range", placeholder: "e.g. Core" },
      { key: "storage", label: "Storage", placeholder: "e.g. CHILLED" },
      { key: "temperature", label: "Temperature", placeholder: "e.g. CHILLED" },
      { key: "halalStatus", excelKey: "Halal", label: "Halal Status", placeholder: "Yes / No" },
      { key: "hasTechSpecSheet", label: "Tech Spec Sheet", placeholder: "Yes / No" },
    ],
  },
  {
    title: "Shipping Information",
    fields: [
      { key: "shippingFrom", label: "Shipping From", placeholder: "e.g. India" },
      { key: "shippingMode", label: "Shipping Mode", placeholder: "e.g. SHIP" },
      { key: "port", label: "Port", placeholder: "e.g. Cochin" },
      { key: "containerType", label: "Container Type", placeholder: "e.g. Reefer" },
      { key: "incoterm", label: "INCOTERM", placeholder: "e.g. DDP" },
      { key: "leadTimeDays", label: "Lead Time (days)", placeholder: "e.g. 21" },
    ],
  },
  {
    title: "Additional Information",
    fields: [
      { key: "hsCode", label: "HS Code", placeholder: "e.g. 04072100" },
      { key: "storageTemperature", label: "Storage Temperature", placeholder: "e.g. 4°C" },
      {
        key: "transportTemperature",
        label: "Transportation Temperature",
        placeholder: "e.g. 1°C",
      },
      { key: "productType", label: "Product Type", placeholder: "e.g. Non-DG" },
    ],
  },
];

interface ProductSpecsFormProps {
  value: ProductSpecs;
  onChange: (specs: ProductSpecs) => void;
}

export function ProductSpecsForm({ value, onChange }: ProductSpecsFormProps) {
  // Edit the detail where it is already stored, so an imported product never
  // ends up with two different values for it
  const storedKey = (field: { key: string; excelKey?: string }) =>
    field.excelKey && value[field.key] == null && value[field.excelKey] != null
      ? field.excelKey
      : field.key;
  const text = (key: string) => (value[key] == null ? "" : String(value[key]));

  const setField = (key: string, fieldValue: string) => {
    const next = { ...value };
    if (!fieldValue.trim()) delete next[key];
    else next[key] = fieldValue;
    onChange(next);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        These fields appear on the product detail page (Product Details, Stock,
        Shipping, etc.). Leave blank to hide a field.
      </p>
      {SECTIONS.map((section) => (
        <div key={section.title} className="space-y-3 rounded-lg border border-border p-4">
          <h4 className="font-semibold text-dark-gray">{section.title}</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {section.fields.map((field) => (
              <div
                key={field.key}
                className={
                  field.multiline ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"
                }
              >
                <Label>{field.label}</Label>
                {field.multiline ? (
                  <Textarea
                    value={text(storedKey(field))}
                    placeholder={field.placeholder}
                    onChange={(e) => setField(storedKey(field), e.target.value)}
                    rows={3}
                  />
                ) : (
                  <Input
                    value={text(storedKey(field))}
                    placeholder={field.placeholder}
                    onChange={(e) => setField(storedKey(field), e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
