"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Palette } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppSettingsCard } from "@/components/admin/whatsapp-settings-card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { settingsApi } from "@/lib/api";
import { BASE_CURRENCY, CURRENCY_OPTIONS } from "@/lib/currency";
import { formatApiError } from "@/lib/utils";



export default function SettingsPage() {

  const qc = useQueryClient();

  const { data: settings, isLoading } = useQuery({

    queryKey: ["settings"],

    queryFn: () => settingsApi.list(),

  });



  // Only what the admin typed. Other settings (theme, FAQs, testimonials) are
  // not text and must never be sent back from this page.
  const [edits, setEdits] = useState<Record<string, string>>({});

  const saved = (key: string) => {
    const value = settings?.find((s) => s.key === key)?.value;
    return value == null ? "" : String(value);
  };

  const field = (key: string) => ({
    value: edits[key] ?? saved(key),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setEdits((prev) => ({ ...prev, [key]: e.target.value })),
  });

  const changes = Object.entries(edits)
    .map(([key, value]) => ({ key, value: value.trim() }))
    .filter(({ key, value }) => value !== saved(key));

  const save = useMutation({
    mutationFn: async () => {
      const badRate = changes.find(
        ({ key, value }) =>
          key.startsWith("exchange_rate_") && !(Number(value) > 0),
      );
      if (badRate) throw new Error("Exchange rates must be above 0.");
      return settingsApi.bulk(changes);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["settings"] });
      setEdits({});
      toast.success("Settings saved");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const fields = [

    { key: "site_name", label: "Site Name" },

    { key: "contact_email", label: "Contact Email" },

    { key: "contact_phone", label: "Contact Phone" },

    { key: "support_address", label: "Support Address" },

    {
      key: "promotional_message",
      label: "Promotional Message",
      hint: "Shown in the top announcement bar on the storefront",
    },

  ];



  const rateFields = [

    { key: "exchange_rate_aed", label: "USD → AED Rate", hint: "1 USD in AED (default: 3.6725)" },

    { key: "exchange_rate_sgd", label: "USD → SGD Rate", hint: "1 USD in SGD (default: 1.345)" },

  ];



  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Settings</h2>
          <p className="text-muted">Global marketplace configuration</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/theme">
            <Palette className="h-4 w-4" />
            Theme & Branding
          </Link>
        </Button>
      </div>



      {settings ? <WhatsAppSettingsCard settings={settings} /> : null}

      <div className="rounded-xl border border-border bg-white p-6 shadow-sm">

        <h3 className="mb-4 font-semibold">Currency</h3>

        <p className="mb-4 text-sm text-muted">

          All product prices are stored in {BASE_CURRENCY}. Exchange rates power AED and SGD

          conversion on the storefront.

        </p>

        <div className="mb-4 flex flex-wrap gap-2">

          {CURRENCY_OPTIONS.map((c) => (

            <span

              key={c.code}

              className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"

            >

              {c.code} — {c.label}

            </span>

          ))}

        </div>

        <div className="space-y-4">

          <div className="space-y-1.5">

            <Label>Default Display Currency</Label>

            <Input value={saved("default_currency") || BASE_CURRENCY} readOnly className="bg-background" />

            <p className="text-xs text-muted">Base currency is fixed to USD for international consistency.</p>

          </div>

          {rateFields.map((f) => (

            <div key={f.key} className="space-y-1.5">

              <Label>{f.label}</Label>

              <Input

                type="number"

                step="0.0001"

                {...field(f.key)}

                placeholder={f.hint}

              />

            </div>

          ))}

        </div>

      </div>



      <div className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-sm">

        <h3 className="font-semibold">General</h3>

        {isLoading ? (

          <p className="text-muted">Loading...</p>

        ) : (

          fields.map((f) => (

            <div key={f.key} className="space-y-1.5">

              <Label>{f.label}</Label>

              <Input

                {...field(f.key)}

              />

              {"hint" in f && f.hint ? (
                <p className="text-xs text-muted">{f.hint}</p>
              ) : null}

            </div>

          ))

        )}

        <Button
          onClick={() => save.mutate()}
          disabled={save.isPending || isLoading || changes.length === 0}
        >

          {save.isPending ? "Saving..." : "Save Settings"}

        </Button>

      </div>

    </div>

  );

}

