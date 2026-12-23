"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MoveButtons, moved } from "@/components/admin/move-buttons";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useUnsavedWarning } from "@/hooks/use-unsaved-warning";
import { settingsApi } from "@/lib/api";
import { STOREFRONT_URL } from "@/lib/site-urls";
import { formatApiError } from "@/lib/utils";
import { useConfirm } from "@/providers/confirm-provider";

type Entry = Record<string, unknown> & { id: string };

export interface ContentField {
  key: string;
  label: string;
  type?: "text" | "textarea" | "rating";
  required?: boolean;
  /** Two short fields share a row */
  half?: boolean;
  maxLength: number;
}

interface ContentListEditorProps {
  /** Setting that holds the list, e.g. "faqs" */
  settingKey: string;
  title: string;
  description: string;
  /** "FAQ", "testimonial" */
  noun: string;
  fields: ContentField[];
  /** Field whose text names an entry */
  titleField: string;
  viewPath: string;
  note?: React.ReactNode;
}

function readList(value: unknown): Entry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object")
    .map((row, i) => ({ ...row, id: String(row.id || `entry-${i + 1}`) }));
}

/** Add, edit, order and remove a list of texts shown on the storefront. */
export function ContentListEditor(props: ContentListEditorProps) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["settings"],
    queryFn: () => settingsApi.list(),
  });

  if (isLoading) return <p className="py-16 text-center text-muted">Loading…</p>;
  if (isError || !data) {
    return (
      <div role="alert" className="py-16 text-center">
        <p className="text-muted">This page could not load.</p>
        <Button className="mt-4" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  const saved = data.find((s) => s.key === props.settingKey)?.value;
  return <Editor {...props} saved={readList(saved)} />;
}

function Editor({
  settingKey,
  title,
  description,
  noun,
  fields,
  titleField,
  viewPath,
  note,
  saved,
}: ContentListEditorProps & { saved: Entry[] }) {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const [list, setList] = useState(saved);
  const [baseline, setBaseline] = useState(() => JSON.stringify(saved));
  const [openId, setOpenId] = useState<string | null>(null);
  const unsaved = JSON.stringify(list) !== baseline;
  useUnsavedWarning(unsaved);

  const missing = (entry: Entry) =>
    fields.filter((f) => f.required && !String(entry[f.key] ?? "").trim());
  const incomplete = list.find((entry) => missing(entry).length > 0);

  const save = useMutation({
    mutationFn: () => settingsApi.bulk([{ key: settingKey, value: list }]),
    onSuccess: () => {
      setBaseline(JSON.stringify(list));
      void qc.invalidateQueries({ queryKey: ["settings"] });
      toast.success(`${title} saved`);
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const trySave = () => {
    if (incomplete) {
      setOpenId(incomplete.id);
      toast.error(
        `Fill in ${missing(incomplete)
          .map((f) => f.label.toLowerCase())
          .join(" and ")} first.`,
      );
      return;
    }
    save.mutate();
  };

  const setField = (id: string, key: string, value: unknown) =>
    setList((prev) => prev.map((e) => (e.id === id ? { ...e, [key]: value } : e)));

  const add = () => {
    const id = crypto.randomUUID();
    setList((prev) => [...prev, { id }]);
    setOpenId(id);
  };

  const remove = async (entry: Entry) => {
    const name = String(entry[titleField] ?? "").trim();
    const answer = name
      ? await confirm({
          title: `Remove “${name}”?`,
          description: "It leaves the website when you save.",
          confirmLabel: "Remove",
        })
      : "confirm";
    if (answer === "confirm") {
      setList((prev) => prev.filter((e) => e.id !== entry.id));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`${STOREFRONT_URL}${viewPath}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
            View on website
          </a>
        </Button>
      </div>
      {note}

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-white px-6 py-12 text-center text-sm text-muted">
          Nothing here yet. Add your first {noun}.
        </p>
      ) : (
        <ul className="space-y-3">
          {list.map((entry, i) => {
            const name = String(entry[titleField] ?? "").trim() || `New ${noun}`;
            const open = openId === entry.id;
            return (
              <li key={entry.id} className="rounded-xl border border-border bg-white shadow-sm">
                <div className="flex items-center gap-1 px-3 py-2">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : entry.id)}
                    className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left text-sm font-semibold hover:bg-background"
                  >
                    <span className="line-clamp-2">{name}</span>
                  </button>
                  <MoveButtons
                    name={name}
                    index={i}
                    count={list.length}
                    onMove={(by) => setList((prev) => moved(prev, i, by))}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${name}`}
                    onClick={() => void remove(entry)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
                {open && (
                  <div className="grid gap-4 border-t border-border p-5 sm:grid-cols-2">
                    {fields.map((f) => {
                      const id = `${entry.id}-${f.key}`;
                      const common = {
                        id,
                        maxLength: f.maxLength,
                        value: String(entry[f.key] ?? ""),
                        onChange: (
                          e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
                        ) => setField(entry.id, f.key, e.target.value),
                      };
                      return (
                        <div
                          key={f.key}
                          className={f.half ? "space-y-1.5" : "space-y-1.5 sm:col-span-2"}
                        >
                          <Label htmlFor={id}>
                            {f.label}
                            {f.required ? " *" : ""}
                          </Label>
                          {f.type === "textarea" ? (
                            <Textarea {...common} className="resize-y" />
                          ) : f.type === "rating" ? (
                            <select
                              id={id}
                              value={Number(entry[f.key] ?? 5)}
                              onChange={(e) =>
                                setField(entry.id, f.key, Number(e.target.value))
                              }
                              className="flex h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                            >
                              {[5, 4, 3, 2, 1].map((n) => (
                                <option key={n} value={n}>
                                  {n} {n === 1 ? "star" : "stars"}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <Input {...common} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Button variant="outline" onClick={add}>
        <Plus className="h-4 w-4" />
        Add {noun}
      </Button>

      <SaveBar
        unsaved={unsaved}
        saving={save.isPending}
        onSave={trySave}
        onDiscard={() => setList(JSON.parse(baseline) as Entry[])}
      />
    </div>
  );
}

/** Stays in view so a change is never left unsaved by accident. */
export function SaveBar({
  unsaved,
  saving,
  onSave,
  onDiscard,
}: {
  unsaved: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  if (!unsaved) return null;
  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-white px-4 py-3 shadow-lg">
      <p className="mr-auto text-sm font-medium">You have unsaved changes</p>
      <Button variant="ghost" onClick={onDiscard} disabled={saving}>
        Discard
      </Button>
      <Button onClick={onSave} disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
}
