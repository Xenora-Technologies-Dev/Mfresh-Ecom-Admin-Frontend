"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Switch from "@radix-ui/react-switch";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { SaveBar } from "@/components/admin/content-list-editor";
import { MoveButtons, moved } from "@/components/admin/move-buttons";
import {
  SectionTextsDialog,
  type SectionRow,
} from "@/components/admin/section-texts-dialog";
import { Button } from "@/components/ui/button";
import { useUnsavedWarning } from "@/hooks/use-unsaved-warning";
import { homepageSectionsApi, settingsApi } from "@/lib/api";
import {
  HOMEPAGE_SECTIONS,
  readHomepageLayout,
  type HomepageLayout,
} from "@/lib/homepage-layout";
import { STOREFRONT_URL } from "@/lib/site-urls";
import { formatApiError } from "@/lib/utils";

export default function HomepagePage() {
  const settings = useQuery({
    queryKey: ["settings"],
    queryFn: () => settingsApi.list(),
  });
  const sections = useQuery({
    queryKey: ["homepage-sections"],
    queryFn: () => homepageSectionsApi.list({ limit: 100 }),
  });

  if (settings.isLoading || sections.isLoading) {
    return <p className="py-16 text-center text-muted">Loading…</p>;
  }
  if (!settings.data || !sections.data) {
    return (
      <div role="alert" className="py-16 text-center">
        <p className="text-muted">This page could not load.</p>
        <Button
          className="mt-4"
          onClick={() => {
            void settings.refetch();
            void sections.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  return (
    <HomepageEditor
      saved={readHomepageLayout(
        settings.data.find((s) => s.key === "homepage_layout")?.value,
      )}
      rows={sections.data.data as unknown as SectionRow[]}
    />
  );
}

function HomepageEditor({
  saved,
  rows,
}: {
  saved: HomepageLayout;
  rows: SectionRow[];
}) {
  const qc = useQueryClient();
  const [layout, setLayout] = useState(saved);
  const [baseline, setBaseline] = useState(saved);
  const [editing, setEditing] = useState<string | null>(null);
  const unsaved = JSON.stringify(layout) !== JSON.stringify(baseline);
  useUnsavedWarning(unsaved);

  const save = useMutation({
    mutationFn: () => settingsApi.bulk([{ key: "homepage_layout", value: layout }]),
    onSuccess: () => {
      setBaseline(layout);
      void qc.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Homepage saved. The website updates within a minute.");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const editingSection = HOMEPAGE_SECTIONS.find((s) => s.key === editing);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <h2 className="text-xl font-bold">Homepage</h2>
          <p className="mt-1 text-sm text-muted">
            Choose what the homepage shows, and in which order. The introduction and
            the main banners always come first.
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={STOREFRONT_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
            View homepage
          </a>
        </Button>
      </div>

      <ol className="divide-y divide-border rounded-xl border border-border bg-white shadow-sm">
        {layout.map((item, i) => {
          const section = HOMEPAGE_SECTIONS.find((s) => s.key === item.key)!;
          return (
            <li key={item.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
              <MoveButtons
                name={section.label}
                index={i}
                count={layout.length}
                onMove={(by) => setLayout((prev) => moved(prev, i, by))}
              />
              <div className="min-w-40 flex-1">
                <p className={item.enabled ? "font-semibold" : "font-semibold text-muted"}>
                  {section.label}
                </p>
                <p className="text-sm text-muted">{section.description}</p>
              </div>
              <div className="ml-auto flex items-center gap-3">
                {section.texts && (
                  <Button variant="outline" size="sm" onClick={() => setEditing(item.key)}>
                    Edit texts
                  </Button>
                )}
                {section.manage && (
                  <Link
                    href={section.manage.href}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    {section.manage.label}
                  </Link>
                )}
                <Switch.Root
                  aria-label={`Show ${section.label}`}
                  checked={item.enabled}
                  onCheckedChange={(enabled) =>
                    setLayout((prev) =>
                      prev.map((s) => (s.key === item.key ? { ...s, enabled } : s)),
                    )
                  }
                  className="relative h-6 w-11 shrink-0 rounded-full bg-gray-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 data-[state=checked]:bg-emerald-700"
                >
                  <Switch.Thumb className="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
                </Switch.Root>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-muted">
        A section with nothing to show, such as Offers without any banners, stays
        off the page even when it is switched on.
      </p>

      <SaveBar
        unsaved={unsaved}
        saving={save.isPending}
        onSave={() => save.mutate()}
        onDiscard={() => setLayout(baseline)}
      />

      {editingSection && (
        <SectionTextsDialog
          sectionKey={editingSection.key}
          label={editingSection.label}
          withHeading={editingSection.texts === "heading-and-points"}
          row={rows.find((r) => r.key === editingSection.key)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
