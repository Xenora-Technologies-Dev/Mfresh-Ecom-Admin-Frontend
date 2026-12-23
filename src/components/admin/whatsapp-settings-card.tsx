"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { settingsApi } from "@/lib/api";
import { PRICE_TERM, PRICE_UNIT } from "@/lib/price-basis";
import { formatApiError } from "@/lib/utils";

const DEFAULT_GREETING = "Hello M Fresh, I would like a quote for:";

type Values = {
  number: string;
  enabled: boolean;
  greeting: string;
  showPrices: boolean;
};

/** Same rule as the server: country code first, 8 to 15 digits. */
function parseNumber(text: string): string | null {
  if (/[^\d\s+().-]/.test(text)) return null;
  const digits = text.replace(/\D/g, "").replace(/^00/, "");
  return digits === "" || /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** Number, switch and message for the storefront's WhatsApp enquiries. */
export function WhatsAppSettingsCard({
  settings,
}: {
  settings: Record<string, unknown>[];
}) {
  const qc = useQueryClient();
  const get = (key: string) => settings.find((s) => s.key === key)?.value;
  const [values, setValues] = useState<Values>(() => ({
    number: get("whatsapp_number") ? `+${String(get("whatsapp_number"))}` : "",
    enabled: get("whatsapp_enabled") !== false,
    greeting: String(get("whatsapp_greeting") ?? "") || DEFAULT_GREETING,
    showPrices: get("whatsapp_show_prices") === true,
  }));
  const set = (patch: Partial<Values>) => setValues((v) => ({ ...v, ...patch }));

  const digits = parseNumber(values.number);
  const greeting = values.greeting.trim() || DEFAULT_GREETING;
  const preview = [
    greeting,
    "",
    "Frozen Dorab (MF20394)",
    "Quantity: 2 FCL",
    ...(values.showPrices ? [`Guide price: ${PRICE_TERM} USD 900/${PRICE_UNIT}`] : []),
    "",
    "Name: Sample Buyer",
    "Ref: WA-SAMPLE2",
  ].join("\n");

  const save = useMutation({
    mutationFn: () =>
      settingsApi.bulk([
        { key: "whatsapp_number", value: digits ?? values.number },
        { key: "whatsapp_enabled", value: values.enabled },
        { key: "whatsapp_greeting", value: greeting },
        { key: "whatsapp_show_prices", value: values.showPrices },
      ]),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["settings"] });
      set({ number: digits ? `+${digits}` : "", greeting });
      toast.success("WhatsApp settings saved");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-6 shadow-sm">
      <div>
        <h3 className="font-semibold">WhatsApp enquiries</h3>
        <p className="mt-1 text-sm text-muted">
          Buyers send their enquiries to this number from the storefront.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={values.enabled}
          onChange={(e) => set({ enabled: e.target.checked })}
        />
        Accept enquiries on WhatsApp
      </label>

      <div className="space-y-1.5">
        <Label htmlFor="wa-number">WhatsApp number</Label>
        <Input
          id="wa-number"
          type="tel"
          placeholder="+971 50 123 4567"
          value={values.number}
          onChange={(e) => set({ number: e.target.value })}
          aria-invalid={digits === null}
          aria-describedby="wa-number-hint"
        />
        <p
          id="wa-number-hint"
          className={digits === null ? "text-xs text-red-600" : "text-xs text-muted"}
        >
          {digits === null
            ? "Enter the full number with its country code, 8 to 15 digits, for example +971 50 123 4567."
            : digits === "" || !values.enabled
              ? "Enquiries are off: the storefront shows Contact us instead of WhatsApp."
              : "Include the country code. The number must be active on WhatsApp."}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="wa-greeting">Opening line of the message</Label>
        <Textarea
          id="wa-greeting"
          rows={2}
          maxLength={300}
          value={values.greeting}
          onChange={(e) => set({ greeting: e.target.value })}
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.showPrices}
          onChange={(e) => set({ showPrices: e.target.checked })}
        />
        Include the guide price ({PRICE_TERM} per {PRICE_UNIT}) in the message
      </label>

      <div>
        <p className="mb-1.5 text-sm font-medium">Preview</p>
        <div className="rounded-xl bg-[#ECE5DD] p-3">
          <p className="whitespace-pre-wrap break-words rounded-lg bg-[#DCF8C6] px-3 py-2 text-sm leading-relaxed text-[#111B21]">
            {preview}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => save.mutate()}
          disabled={save.isPending || digits === null}
        >
          {save.isPending ? "Saving..." : "Save WhatsApp settings"}
        </Button>
        {digits ? (
          <Button asChild variant="outline">
            <a
              href={`https://wa.me/${digits}?text=${encodeURIComponent(preview)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Test on WhatsApp
            </a>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
