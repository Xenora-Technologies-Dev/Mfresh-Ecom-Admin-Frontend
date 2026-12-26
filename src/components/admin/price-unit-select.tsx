"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { settingsApi } from "@/lib/api";
import { DEFAULT_PRICE_UNITS } from "@/lib/price-basis";
import { formatApiError } from "@/lib/utils";

const SETTING_KEY = "price_units";
const MAX_LENGTH = 20;

function savedUnits(settings: Record<string, unknown>[] | undefined): string[] {
  const value = settings?.find((s) => s.key === SETTING_KEY)?.value;
  return Array.isArray(value) && value.length
    ? value.map(String)
    : DEFAULT_PRICE_UNITS;
}

/** Picks the unit a price is quoted per; Add saves a new unit for every product. */
export function PriceUnitSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (unit: string) => void;
}) {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: settingsApi.list,
  });
  const units = savedUnits(settings);
  const options = units.includes(value) ? units : [...units, value];

  const add = useMutation({
    mutationFn: async (unit: string) => {
      // Read again first, so units added elsewhere meanwhile are kept
      const current = savedUnits(await settingsApi.list());
      const existing = current.find(
        (u) => u.toLowerCase() === unit.toLowerCase(),
      );
      if (existing) return existing;
      await settingsApi.upsert(SETTING_KEY, [...current, unit]);
      return unit;
    },
    onSuccess: (unit) => {
      void qc.invalidateQueries({ queryKey: ["settings"] });
      onChange(unit);
      setDraft("");
      setAdding(false);
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const submit = () => {
    const unit = draft.trim().replace(/\s+/g, " ");
    if (unit && !add.isPending) add.mutate(unit);
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor="price-unit">Price unit *</Label>
      <div className="flex gap-2">
        <select
          id="price-unit"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex h-10 w-full min-w-0 rounded-lg border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          {options.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
        {!adding && (
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            onClick={() => setAdding(true)}
          >
            <Plus className="h-4 w-4" />
            Add unit
          </Button>
        )}
      </div>
      {adding && (
        <div className="flex gap-2">
          <Input
            autoFocus
            aria-label="New price unit"
            placeholder="New unit, e.g. Tray"
            maxLength={MAX_LENGTH}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") setAdding(false);
            }}
          />
          <Button
            type="button"
            className="shrink-0"
            disabled={!draft.trim() || add.isPending}
            onClick={submit}
          >
            {add.isPending ? "Adding…" : "Add"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="shrink-0"
            onClick={() => setAdding(false)}
          >
            Cancel
          </Button>
        </div>
      )}
      <p className="text-xs text-muted">
        The storefront shows this product&apos;s price per {value}.
      </p>
    </div>
  );
}
