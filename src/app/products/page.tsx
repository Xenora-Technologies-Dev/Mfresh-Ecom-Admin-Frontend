"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Eye, ImageOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, StatusBadge } from "@/components/admin/data-table";
import { CountryFlags } from "@/components/admin/country-select";
import { Button } from "@/components/ui/button";
import { PRICE_TERM, priceUnitOf } from "@/lib/price-basis";
import { categoriesApi, productsApi, type ProductChange } from "@/lib/api";
import { storageUrl } from "@/lib/api/client";
import { downloadCsv, formatApiError, formatPriceUsd } from "@/lib/utils";
import { useConfirm } from "@/providers/confirm-provider";

const SELECT =
  "h-10 rounded-lg border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";
const PAGE_SIZE = 25;

const STATUS_FILTERS: Record<
  string,
  { label: string; params: Record<string, string> }
> = {
  visible: { label: "On the storefront", params: { isActive: "true" } },
  hidden: { label: "Hidden", params: { isActive: "false" } },
  soldout: { label: "Sold out", params: { soldOut: "true" } },
};

/** One-step changes for ticked products, with the words for the result. */
const CHANGES: Record<
  string,
  { label: string; change: ProductChange; done: string }
> = {
  show: { label: "Show on the storefront", change: { isActive: true }, done: "shown on the storefront" },
  hide: { label: "Hide from the storefront", change: { isActive: false }, done: "hidden" },
  soldout: { label: "Mark as sold out", change: { soldOut: true }, done: "marked as sold out" },
  available: { label: "Mark as available", change: { soldOut: false }, done: "marked as available" },
  feature: { label: "Add to featured", change: { featured: true }, done: "added to featured" },
  unfeature: { label: "Remove from featured", change: { featured: false }, done: "removed from featured" },
  new: { label: "Add to new arrivals", change: { isNew: true }, done: "added to new arrivals" },
  old: { label: "Remove from new arrivals", change: { isNew: false }, done: "removed from new arrivals" },
};

const products = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

const columns: ColumnDef<Record<string, unknown>, unknown>[] = [
  {
    accessorKey: "name",
    header: "Product",
    cell: ({ row }) => {
      const images = row.original.additionalImageUrls as string[] | undefined;
      const src = (row.original.imageUrl as string | null) ?? images?.[0];
      return (
        <div className="flex min-w-56 items-center gap-3">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background">
            {src ? (
              <Image
                src={storageUrl(src)}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
                unoptimized
              />
            ) : (
              <ImageOff className="h-4 w-4 text-muted" aria-label="No photo" />
            )}
          </div>
          <span className="font-medium">{String(row.original.name)}</span>
        </div>
      );
    },
  },
  {
    id: "category",
    header: "Category",
    cell: ({ row }) =>
      (row.original.category as { name?: string })?.name ?? "—",
  },
  {
    id: "country",
    header: "Origin",
    cell: ({ row }) => (
      <CountryFlags countries={row.original.country as string | null} flagsOnly />
    ),
  },
  {
    id: "price",
    header: `${PRICE_TERM} price`,
    cell: ({ row }) => {
      const min = Number(row.original.minPrice ?? row.original.price ?? 0);
      const max = Number(row.original.maxPrice ?? min);
      const range =
        min === max
          ? formatPriceUsd(min)
          : `${formatPriceUsd(min)} – ${formatPriceUsd(max)}`;
      return `${range}/${priceUnitOf(row.original)}`;
    },
  },
  {
    id: "moq",
    header: "MOQ",
    cell: ({ row }) => {
      const moq = row.original.moq as number;
      const unit = String(row.original.unit ?? row.original.moqUnit ?? "");
      return unit ? `${moq} ${unit}` : String(moq);
    },
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => {
      const soldOut = Boolean(row.original.soldOut);
      const active = Boolean(row.original.isActive);
      if (!active) return <StatusBadge active={false} />;
      if (soldOut) {
        return (
          <span className="inline-flex rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
            Sold Out
          </span>
        );
      }
      return <StatusBadge active />;
    },
  },
];

function ProductsPageContent() {
  const qc = useQueryClient();
  const confirm = useConfirm();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const limit = Number(searchParams.get("rows")) || PAGE_SIZE;
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";
  const photoMissing = searchParams.get("photo") === "missing";
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

  const [searchInput, setSearchInput] = useState(search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [change, setChange] = useState("");

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value == null || value === "") next.delete(key);
        else next.set(key, value);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, router, searchParams],
  );

  // Search once typing pauses, not on every letter
  useEffect(() => {
    if (searchInput.trim() === search) return;
    const timer = setTimeout(() => {
      updateParams({ search: searchInput.trim(), page: null });
      setSelected(new Set());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  /** Ticks only ever cover the rows on screen, so any new list clears them. */
  const showList = (patch: Record<string, string | null>) => {
    setSelected(new Set());
    updateParams(patch);
  };

  const filters = {
    search,
    sortBy,
    sortOrder: sortOrder as "asc" | "desc",
    categoryId: category,
    ...(photoMissing ? { hasPhoto: "false" } : {}),
    ...STATUS_FILTERS[status]?.params,
  };
  const { data, isLoading } = useQuery({
    queryKey: ["products", { page, limit, ...filters }],
    queryFn: () => productsApi.list({ page, limit, ...filters }),
    placeholderData: keepPreviousData,
  });

  const { data: categoryData } = useQuery({
    queryKey: ["categories", "options"],
    queryFn: () =>
      categoriesApi.list({ limit: 100, sortBy: "name", sortOrder: "asc" }),
  });
  const categories = (categoryData?.data ?? []).map((c) => ({
    id: String(c.id),
    name: String(c.name),
  }));

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["products"] });
    void qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productsApi.remove(id),
    onSuccess: () => {
      refresh();
      toast.success("Product deleted");
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const changeMutation = useMutation({
    mutationFn: ({ ids, change: next }: { ids: string[]; change: ProductChange; done: string }) =>
      productsApi.bulkUpdate(ids, next),
    onSuccess: ({ updated }, { done }) => {
      refresh();
      setSelected(new Set());
      setChange("");
      toast.success(`${products(updated)} ${done}`);
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const applyChange = async () => {
    const ids = [...selected];
    const target = categories.find((c) => `category:${c.id}` === change);
    if (!target) {
      const known = CHANGES[change];
      if (known) changeMutation.mutate({ ids, ...known });
      return;
    }
    const answer = await confirm({
      title: `Move ${products(ids.length)} to ${target.name}?`,
      description: "Their current categories are not remembered.",
      confirmLabel: "Move",
    });
    if (answer === "confirm") {
      changeMutation.mutate({
        ids,
        change: { categoryId: target.id },
        done: `moved to ${target.name}`,
      });
    }
  };

  const askDelete = async (row: Record<string, unknown>) => {
    const id = String(row.id);
    const active = Boolean(row.isActive);
    const answer = await confirm({
      title: `Delete “${String(row.name)}”?`,
      description: active
        ? "Hiding takes it off the storefront and keeps its details and photos here. Deleting removes them for good."
        : "It is already hidden from the storefront. Deleting removes its details and photos for good.",
      alternativeLabel: active ? "Hide from storefront" : undefined,
      confirmLabel: "Delete permanently",
    });
    if (answer === "alternative") {
      changeMutation.mutate({ ids: [id], ...CHANGES.hide });
    }
    if (answer === "confirm") deleteMutation.mutate(id);
  };

  const listQuery = searchParams.toString();
  const returnQs = listQuery ? `?return=${encodeURIComponent(listQuery)}` : "";
  const filtered = Boolean(search || category || status || photoMissing);

  return (
    <DataTable
      title="Products"
      columns={[
        ...columns,
        {
          id: "actions",
          header: "Actions",
          cell: ({ row }) => (
            <div className="flex items-center gap-3 whitespace-nowrap">
              <Link
                href={`/products/${row.original.id}/view${returnQs}`}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                <Eye className="h-3.5 w-3.5" />
                View
              </Link>
              <Link
                href={`/products/${row.original.id}${returnQs}`}
                className="text-sm font-medium text-muted hover:text-primary hover:underline"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => void askDelete(row.original)}
                className="inline-flex items-center gap-1 text-sm font-medium text-red-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          ),
        },
      ]}
      data={data?.data ?? []}
      total={data?.meta.total ?? 0}
      page={page}
      limit={limit}
      search={searchInput}
      searchPlaceholder="Name, brand, product code or country"
      sortBy={sortBy}
      sortOrder={sortOrder}
      isLoading={isLoading}
      onPageChange={(p) => showList({ page: p <= 1 ? null : String(p) })}
      onLimitChange={(n) =>
        showList({ rows: n === PAGE_SIZE ? null : String(n), page: null })
      }
      onSearchChange={setSearchInput}
      onSortChange={(sb, so) =>
        showList({
          sortBy: sb === "createdAt" ? null : sb,
          sortOrder: so === "desc" ? null : so,
          page: null,
        })
      }
      onExport={async () => {
        try {
          downloadCsv(await productsApi.export(filters), "products.csv");
        } catch (err) {
          toast.error(formatApiError(err));
        }
      }}
      filters={
        <>
          <select
            aria-label="Category"
            className={SELECT}
            value={category}
            onChange={(e) => showList({ category: e.target.value, page: null })}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            className={SELECT}
            value={status}
            onChange={(e) => showList({ status: e.target.value, page: null })}
          >
            <option value="">Any status</option>
            {Object.entries(STATUS_FILTERS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <label className="flex h-10 items-center gap-2 px-1 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={photoMissing}
              onChange={(e) =>
                showList({ photo: e.target.checked ? "missing" : null, page: null })
              }
            />
            Without a photo
          </label>
          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput("");
                showList({
                  search: null,
                  category: null,
                  status: null,
                  photo: null,
                  page: null,
                });
              }}
            >
              Clear filters
            </Button>
          )}
        </>
      }
      selection={{
        ids: selected,
        onChange: setSelected,
        actions: (
          <>
            <select
              aria-label="Change for the selected products"
              className={SELECT}
              value={change}
              onChange={(e) => setChange(e.target.value)}
            >
              <option value="">Choose a change…</option>
              {Object.entries(CHANGES).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
              <optgroup label="Move to category">
                {categories.map((c) => (
                  <option key={c.id} value={`category:${c.id}`}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            </select>
            <Button
              disabled={!change || changeMutation.isPending}
              onClick={() => void applyChange()}
            >
              {changeMutation.isPending ? "Applying…" : "Apply"}
            </Button>
          </>
        ),
      }}
      actions={
        <Button size="sm" asChild>
          <Link href="/products/new">
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        </Button>
      }
    />
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-sm text-muted">Loading products…</div>
      }
    >
      <ProductsPageContent />
    </Suspense>
  );
}
