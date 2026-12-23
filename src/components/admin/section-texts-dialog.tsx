"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MoveButtons, moved } from "@/components/admin/move-buttons";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { homepageSectionsApi } from "@/lib/api";
import { formatApiError } from "@/lib/utils";

type Point = { title: string; description: string; icon?: string };

export interface SectionRow {
  id: string;
  key: string;
  title: string;
  subtitle?: string | null;
  config?: ({ items?: Point[] } & Record<string, unknown>) | null;
}

/** Names the storefront knows (components/home/section-icons.ts) */
const ICONS = [
  { value: "ShieldCheck", label: "Shield" },
  { value: "BadgeCheck", label: "Badge" },
  { value: "Lock", label: "Lock" },
  { value: "Globe", label: "Globe" },
  { value: "Truck", label: "Truck" },
  { value: "TrendingDown", label: "Lower price" },
  { value: "Headset", label: "Support" },
];

const MAX_POINTS = 4;

export function SectionTextsDialog({
  sectionKey,
  label,
  withHeading,
  row,
  onClose,
}: {
  sectionKey: string;
  label: string;
  withHeading: boolean;
  row?: SectionRow;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(row?.title ?? label);
  const [subtitle, setSubtitle] = useState(row?.subtitle ?? "");
  const [points, setPoints] = useState<Point[]>(row?.config?.items ?? []);

  const setPoint = (index: number, patch: Partial<Point>) =>
    setPoints((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const save = useMutation({
    mutationFn: () => {
      const data = {
        title: title.trim() || label,
        subtitle: subtitle.trim() || null,
        isEnabled: true,
        config: {
          ...(row?.config ?? {}),
          items: points.map((p) => ({
            ...p,
            title: p.title.trim(),
            description: p.description.trim(),
          })),
        },
      };
      return row
        ? homepageSectionsApi.update(row.id, data)
        : homepageSectionsApi.create({ key: sectionKey, ...data });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["homepage-sections"] });
      toast.success(`${label} saved`);
      onClose();
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const incomplete = points.some((p) => !p.title.trim());

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl focus:outline-none">
          <Dialog.Title className="text-lg font-bold">{label}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted">
            Only promise what you can keep. Buyers read these as commitments.
          </Dialog.Description>

          <div className="mt-5 space-y-4">
            {withHeading && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="section-title">Heading</Label>
                  <Input
                    id="section-title"
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="section-subtitle">Line below the heading</Label>
                  <Input
                    id="section-subtitle"
                    maxLength={200}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                  />
                </div>
              </>
            )}
            {points.map((point, i) => {
              const name = `point ${i + 1}`;
              return (
                <fieldset key={i} className="rounded-xl border border-border p-4">
                  <legend className="sr-only">Point {i + 1}</legend>
                  <div className="flex items-center gap-1">
                    <p className="mr-auto text-sm font-semibold">Point {i + 1}</p>
                    <MoveButtons
                      name={name}
                      index={i}
                      count={points.length}
                      onMove={(by) => setPoints((prev) => moved(prev, i, by))}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${name}`}
                      onClick={() =>
                        setPoints((prev) => prev.filter((_, j) => j !== i))
                      }
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                  <div className="mt-2 grid gap-3 sm:grid-cols-[1fr_9rem]">
                    <Input
                      aria-label={`Title of ${name}`}
                      placeholder="Title"
                      maxLength={80}
                      value={point.title}
                      onChange={(e) => setPoint(i, { title: e.target.value })}
                    />
                    <select
                      aria-label={`Icon of ${name}`}
                      value={point.icon ?? "ShieldCheck"}
                      onChange={(e) => setPoint(i, { icon: e.target.value })}
                      className="h-10 rounded-lg border border-border bg-white px-3 text-sm"
                    >
                      {ICONS.map((icon) => (
                        <option key={icon.value} value={icon.value}>
                          {icon.label}
                        </option>
                      ))}
                    </select>
                    <Input
                      aria-label={`Text of ${name}`}
                      placeholder="One short sentence"
                      maxLength={200}
                      value={point.description}
                      onChange={(e) => setPoint(i, { description: e.target.value })}
                      className="sm:col-span-2"
                    />
                  </div>
                </fieldset>
              );
            })}
            {points.length < MAX_POINTS && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPoints((prev) => [
                    ...prev,
                    { title: "", description: "", icon: "ShieldCheck" },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                Add a point
              </Button>
            )}
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={incomplete || save.isPending}
              onClick={() => save.mutate()}
            >
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
