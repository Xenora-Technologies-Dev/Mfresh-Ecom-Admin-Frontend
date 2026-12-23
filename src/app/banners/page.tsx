"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type ColumnDef } from "@tanstack/react-table";
import { Plus, Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import { DataTable } from "@/components/admin/data-table";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { BannerImageUploader } from "@/components/admin/banner-image-uploader";
import { useUploadGuard } from "@/hooks/use-upload-guard";
import { bannersApi, settingsApi } from "@/lib/api";
import { storageUrl } from "@/lib/api/client";
import { readHomepageLayout } from "@/lib/homepage-layout";
import { cn, downloadCsv, formatApiError } from "@/lib/utils";
import { useConfirm } from "@/providers/confirm-provider";

const BANNER_TYPES = [
  {
    value: "HERO_SLIDER",
    label: "Main banner",
    hint: "The large banners at the top of the homepage. Use a 1920 × 800 image with the text in it; the whole banner opens the link.",
  },
  {
    value: "OFFER",
    label: "Offer",
    hint: "Smaller cards in the homepage’s Offers section, with the title and text below the image.",
  },
  {
    value: "MOBILE",
    label: "Main banner for phones",
    hint: "Replaces the main banner on phones. The first one replaces the first main banner, the second one the second, by order number.",
  },
];

/** CATEGORY and POPUP banners exist in older data but show nowhere. */
const typeLabel = (type: unknown) =>
  BANNER_TYPES.find((t) => t.value === type)?.label ?? "Not used on the website";

/** The banner as buyers will see it. */
function BannerPreview({ form }: { form: Record<string, unknown> }) {
  const src = storageUrl(String(form.imageUrl || form.image || ""));
  const isOffer = form.type === "OFFER";
  const image = src ? (
    <Image
      src={src}
      alt=""
      fill
      className={isOffer ? "object-cover" : "object-contain"}
      unoptimized
    />
  ) : (
    <span className="flex h-full items-center justify-center text-xs text-muted">
      Add an image to see it here
    </span>
  );

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">Preview</p>
      <div className="rounded-xl bg-background p-4">
        {isOffer ? (
          <div className="mx-auto max-w-72 overflow-hidden rounded-xl border border-border bg-white shadow-sm">
            <div className="relative aspect-[16/9] bg-white">{image}</div>
            <div className="p-4">
              <p className="line-clamp-2 text-sm font-bold">{String(form.title || "Title")}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted">{String(form.subtitle ?? "")}</p>
              <p className="mt-3 text-xs font-semibold text-emerald-700">
                {String(form.ctaText || "Learn More")} →
              </p>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "relative mx-auto aspect-[12/5] overflow-hidden rounded-xl bg-white shadow-sm",
              form.type === "MOBILE" && "max-w-72",
            )}
          >
            {image}
          </div>
        )}
      </div>
    </div>
  );
}

function toBannerPayload(form: Record<string, unknown>) {
  return {
    title: String(form.title ?? "").trim(),
    subtitle: form.subtitle ? String(form.subtitle) : null,
    image: form.image ? String(form.image) : null,
    ctaText: form.ctaText ? String(form.ctaText) : null,
    ctaLink: form.ctaLink ? String(form.ctaLink) : null,
    type: String(form.type ?? "HERO_SLIDER"),
    sortOrder: Number(form.sortOrder) || 0,
    isEnabled: form.isEnabled !== false,
  };
}

function toBannerForm(row: Record<string, unknown>) {
  return {
    title: row.title ?? "",
    subtitle: row.subtitle ?? "",
    image: row.image ?? "",
    imageUrl: row.imageUrl,
    ctaText: row.ctaText ?? "",
    ctaLink: row.ctaLink ?? "",
    type: row.type ?? "HERO_SLIDER",
    sortOrder: row.sortOrder ?? 0,
    isEnabled: row.isEnabled !== false,
  };
}

function ToggleCell({ id, enabled }: { id: string; enabled: boolean }) {
  const qc = useQueryClient();
  const toggle = useMutation({
    mutationFn: (v: boolean) => bannersApi.toggle(id, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["banners"] });
      toast.success(enabled ? "Banner disabled" : "Banner enabled");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });
  return (
    <Button
      size="sm"
      variant={enabled ? "default" : "outline"}
      onClick={() => toggle.mutate(!enabled)}
      disabled={toggle.isPending}
    >
      {enabled ? "Enabled" : "Disabled"}
    </Button>
  );
}

const baseColumns: ColumnDef<Record<string, unknown>, unknown>[] = [
  {
    accessorKey: "imageUrl",
    header: "Image",
    cell: ({ row }) => {
      const url = storageUrl(
        (row.original.imageUrl as string) ?? (row.original.image as string),
      );
      if (!url) return <span className="text-xs text-muted">—</span>;
      return (
        <div className="relative h-10 w-16 overflow-hidden rounded-md border border-border">
          <Image src={url} alt="" fill className="object-cover" unoptimized />
        </div>
      );
    },
  },
  { accessorKey: "title", header: "Title" },
  {
    accessorKey: "type",
    header: "Shown as",
    enableSorting: false,
    cell: ({ getValue }) => typeLabel(getValue()),
  },
  {
    accessorKey: "isEnabled",
    header: "Enabled",
    cell: ({ row, getValue }) => (
      <ToggleCell id={row.original.id as string} enabled={Boolean(getValue())} />
    ),
  },
  { accessorKey: "sortOrder", header: "Order" },
];

export default function BannersPage() {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const searchParams = useSearchParams();
  const [typeFilter, setTypeFilter] = useState(() => {
    const type = searchParams.get("type") ?? "";
    return BANNER_TYPES.some((t) => t.value === type) ? type : "";
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("sortOrder");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({
    type: "HERO_SLIDER",
    isEnabled: true,
    sortOrder: 0,
  });
  const [imageUploading, setImageUploading] = useState(false);
  const { requestClose } = useUploadGuard(imageUploading);

  const closeModal = () => {
    if (!requestClose()) return;
    setModalOpen(false);
    setImageUploading(false);
  };

  const params = {
    page,
    limit: 10,
    search,
    sortBy,
    sortOrder,
    ...(typeFilter ? { type: typeFilter } : {}),
  };

  const { data, isLoading } = useQuery({
    queryKey: ["banners", params],
    queryFn: () => bannersApi.list(params),
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => settingsApi.list(),
  });
  const offersOff =
    settings !== undefined &&
    !readHomepageLayout(
      settings.find((s) => s.key === "homepage_layout")?.value,
    ).find((s) => s.key === "offers")?.enabled;

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.title) throw new Error("Title is required.");
      const link = String(form.ctaLink ?? "").trim();
      if (link && !/^(\/|https:\/\/)/.test(link)) {
        throw new Error("The link must start with / or https://");
      }
      if (!form.type) throw new Error("Banner type is required.");
      const payload = toBannerPayload(form);
      if (editing?.id) return bannersApi.update(editing.id as string, payload);
      return bannersApi.create(payload);
    },
    onSuccess: () => {
      const wasEdit = Boolean(editing?.id);
      qc.invalidateQueries({ queryKey: ["banners"] });
      setModalOpen(false);
      setEditing(null);
      setForm({ type: typeFilter || "HERO_SLIDER", isEnabled: true, sortOrder: 0 });
      toast.success(
        wasEdit ? "Banner updated successfully" : "Banner created successfully",
      );
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => bannersApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["banners"] });
      toast.success("Banner deleted successfully");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const askDelete = async (row: Record<string, unknown>) => {
    const id = row.id as string;
    const enabled = Boolean(row.isEnabled);
    const answer = await confirm({
      title: `Delete the banner “${String(row.title)}”?`,
      description: enabled
        ? "Hiding takes it off the website and keeps it here for later. Deleting cannot be undone."
        : "It is already hidden from the website. Deleting cannot be undone.",
      alternativeLabel: enabled ? "Hide from the website" : undefined,
      confirmLabel: "Delete permanently",
    });
    if (answer === "alternative") hideMutation.mutate(id);
    if (answer === "confirm") deleteMutation.mutate(id);
  };

  const hideMutation = useMutation({
    mutationFn: (id: string) => bannersApi.toggle(id, false),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["banners"] });
      toast.success("Banner hidden");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const actionColumns: ColumnDef<Record<string, unknown>, unknown>[] = [
    ...baseColumns,
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit"
            onClick={() => {
              setEditing(row.original);
              setForm(toBannerForm(row.original));
              setModalOpen(true);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete"
            onClick={() => void askDelete(row.original)}
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={typeFilter === "" ? "default" : "outline"}
          onClick={() => {
            setTypeFilter("");
            setPage(1);
          }}
        >
          All
        </Button>
        {BANNER_TYPES.map((t) => (
          <Button
            key={t.value}
            size="sm"
            variant={typeFilter === t.value ? "default" : "outline"}
            onClick={() => {
              setTypeFilter(t.value);
              setPage(1);
            }}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {offersOff && (typeFilter === "" || typeFilter === "OFFER") && (
        <p className="rounded-lg border border-border bg-white px-4 py-3 text-sm">
          Offer banners are not on the homepage at the moment. Check their texts
          and links first, then switch on Offers under{" "}
          <Link href="/homepage-sections" className="font-medium text-primary underline">
            Homepage
          </Link>
          .
        </p>
      )}

      <DataTable
        title="Banners"
        columns={actionColumns}
        data={data?.data ?? []}
        total={data?.meta.total ?? 0}
        page={page}
        limit={10}
        search={search}
        sortBy={sortBy}
        sortOrder={sortOrder}
        isLoading={isLoading}
        onPageChange={setPage}
        onSearchChange={(s) => {
          setSearch(s);
          setPage(1);
        }}
        onSortChange={(sb, so) => {
          setSortBy(sb);
          setSortOrder(so);
        }}
        onExport={async () => {
          const csv = await bannersApi.export(params);
          downloadCsv(csv, "banners.csv");
        }}
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setForm({
                type: typeFilter || "HERO_SLIDER",
                isEnabled: true,
                sortOrder: 0,
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Banner
          </Button>
        }
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-bold">
              {editing ? "Edit" : "Create"} Banner
            </h3>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="banner-title">Title *</Label>
                <Input
                  id="banner-title"
                  value={String(form.title ?? "")}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="banner-subtitle">Subtitle</Label>
                <Input
                  id="banner-subtitle"
                  value={String(form.subtitle ?? "")}
                  onChange={(e) =>
                    setForm({ ...form, subtitle: e.target.value })
                  }
                />
              </div>
              <BannerImageUploader
                value={form.image as string | undefined}
                imageUrl={form.imageUrl as string | undefined}
                bannerId={editing?.id as string | undefined}
                onChange={(path, url) =>
                  setForm((prev) => ({ ...prev, image: path, imageUrl: url }))
                }
                onUploadingChange={setImageUploading}
              />
              <div className="space-y-1.5">
                <Label htmlFor="banner-ctaText">Button text</Label>
                <Input
                  id="banner-ctaText"
                  value={String(form.ctaText ?? "")}
                  onChange={(e) =>
                    setForm({ ...form, ctaText: e.target.value })
                  }
                  placeholder="e.g. Shop Now"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="banner-ctaLink">Link</Label>
                <Input
                  id="banner-ctaLink"
                  value={String(form.ctaLink ?? "")}
                  onChange={(e) =>
                    setForm({ ...form, ctaLink: e.target.value })
                  }
                  placeholder="e.g. /products"
                />
                <p className="text-xs text-muted">
                  A page on your website, such as /products or /categories/rice, or a
                  full https:// address.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="banner-type">Shown as *</Label>
                <select
                  id="banner-type"
                  value={String(form.type ?? "HERO_SLIDER")}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="flex h-10 w-full rounded-lg border border-border px-3 text-sm"
                >
                  {!BANNER_TYPES.some((t) => t.value === form.type) && (
                    <option value={String(form.type)}>{typeLabel(form.type)}</option>
                  )}
                  {BANNER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted">
                  {BANNER_TYPES.find((t) => t.value === form.type)?.hint ??
                    "This older type shows nowhere. Choose another one to use the banner."}
                </p>
              </div>
              <BannerPreview form={form} />
              <div className="space-y-1.5">
                <Label htmlFor="banner-sortOrder">Sort Order</Label>
                <Input
                  id="banner-sortOrder"
                  type="number"
                  value={String(form.sortOrder ?? "")}
                  onChange={(e) =>
                    setForm({ ...form, sortOrder: Number(e.target.value) })
                  }
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isEnabled !== false}
                  onChange={(e) =>
                    setForm({ ...form, isEnabled: e.target.checked })
                  }
                />
                Enabled (visible on storefront)
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || imageUploading}
              >
                {imageUploading
                  ? "Uploading…"
                  : saveMutation.isPending
                    ? "Saving…"
                    : "Save"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
